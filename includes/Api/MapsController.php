<?php

namespace GutenSuiteMap\Api;

use GutenSuiteMap\Database\MapRepository;
use GutenSuiteMap\Database\MarkerRepository;
use GutenSuiteMap\Providers\ProviderRegistry;
use GutenSuiteMap\Schema\CanonicalSchema;

/**
 * /wp-json/gutensuite-map/v1/maps endpoints.
 */
class MapsController
{
    const NS = GUTENSUITE_MAP_REST_NAMESPACE;

    private $maps;

    public function __construct()
    {
        $this->maps = new MapRepository();
        add_action('rest_api_init', [$this, 'register_routes']);
    }

    public function register_routes()
    {
        register_rest_route(self::NS, '/maps', [
            [
                'methods' => \WP_REST_Server::READABLE,
                'callback' => [$this, 'list_maps'],
                'permission_callback' => '__return_true',
                'args' => [
                    'status' => [
                        'type' => 'string',
                        'enum' => ['published', 'draft', 'all'],
                        'default' => 'published',
                    ],
                ],
            ],
            [
                'methods' => \WP_REST_Server::CREATABLE,
                'callback' => [$this, 'create_map'],
                'permission_callback' => [$this, 'can_manage'],
                'args' => [
                    'title' => ['type' => 'string', 'required' => true],
                    'provider' => ['type' => 'string', 'default' => 'osm_leaflet'],
                ],
            ],
        ]);

        register_rest_route(self::NS, '/maps/(?P<id>\d+)', [
            [
                'methods' => \WP_REST_Server::READABLE,
                'callback' => [$this, 'get_map'],
                'permission_callback' => [$this, 'read_permission'],
                'args' => ['id' => ['type' => 'integer', 'required' => true]],
            ],
            [
                'methods' => \WP_REST_Server::EDITABLE,
                'callback' => [$this, 'update_map'],
                'permission_callback' => [$this, 'can_manage'],
            ],
            [
                'methods' => \WP_REST_Server::DELETABLE,
                'callback' => [$this, 'delete_map'],
                'permission_callback' => [$this, 'can_manage'],
            ],
        ]);

        // Public frontend hydration: canonical schema + markers + provider transform.
        register_rest_route(self::NS, '/maps/(?P<id>\d+)/render', [
            'methods' => \WP_REST_Server::READABLE,
            'callback' => [$this, 'render_map'],
            'permission_callback' => '__return_true',
            'args' => [
                'id' => ['type' => 'integer', 'required' => true],
                'provider' => ['type' => 'string', 'default' => ''],
                'mode' => ['type' => 'string', 'default' => ''],
            ],
        ]);
    }

    public function list_maps(\WP_REST_Request $request)
    {
        $status = $request->get_param('status');

        if ($status === 'all' || $status === 'draft') {
            if (!$this->can_manage()) {
                return new \WP_Error('gsm_forbidden', 'Insufficient permissions.', ['status' => 403]);
            }
            $status = $status === 'draft' ? 'draft' : '';
        }

        return rest_ensure_response(['maps' => $this->maps->find($status)]);
    }

    public function get_map($request)
    {
        $map = $this->maps->get((int) $request['id']);
        if (!$map) {
            return new \WP_Error('gsm_not_found', 'Map not found.', ['status' => 404]);
        }
        $map['markers'] = (new MarkerRepository())->find_by_map($map['id']);
        return rest_ensure_response(['map' => $map]);
    }

    public function create_map($request)
    {
        $id = $this->maps->create($request->get_params());

        $response = rest_ensure_response(['map' => $this->maps->get($id)]);
        $response->set_status(201);

        return $response;
    }

    public function update_map($request)
    {
        $ok = $this->maps->update((int) $request['id'], $request->get_params());
        if (!$ok) {
            return new \WP_Error('gsm_not_found', 'Map not found.', ['status' => 404]);
        }
        return rest_ensure_response(['map' => $this->maps->get((int) $request['id'])]);
    }

    public function delete_map($request)
    {
        $ok = $this->maps->delete((int) $request['id']);
        if (!$ok) {
            return new \WP_Error('gsm_not_found', 'Map not found.', ['status' => 404]);
        }
        return rest_ensure_response(['deleted' => true]);
    }

    /**
     * Frontend payload: normalized canonical schema (map + markers)
     * pushed through the active provider's transform().
     */
    public function render_map(\WP_REST_Request $request)
    {
        $map = $this->maps->get((int) $request['id']);
        if (!$map || $map['status'] !== 'published') {
            return new \WP_Error('gsm_not_found', 'Map not found.', ['status' => 404]);
        }

        $markers = (new MarkerRepository())->find_by_map($map['id']);

        $input = array_merge($map['config'], [
            'map_id' => $map['id'],
            'provider' => $request->get_param('provider') ?: $map['provider'],
            'markers' => $markers,
        ]);

        $schema = (new CanonicalSchema())->normalize($input);

        $providerId = $schema['provider'];
        $registry = ProviderRegistry::instance();
        $provider = $registry->get($providerId) ?: $registry->get('osm_leaflet');
        if (!$provider) {
            return new \WP_Error('gsm_no_provider', 'No provider available.', ['status' => 500]);
        }

        // Shortcode-level overrides (mode/height) applied pre-transform.
        $mode = $request->get_param('mode');
        if ($mode && in_array($mode, CanonicalSchema::LAYOUT_MODES, true)) {
            $schema['layout']['mode'] = $mode;
        }

        $payload = $provider->transform($schema);
        $payload['terms'] = (new \GutenSuiteMap\Database\TermRepository())->find();

        return rest_ensure_response($payload);
    }

    public function can_manage()
    {
        return current_user_can('manage_options');
    }

    public function read_permission($request)
    {
        $map = $this->maps->get((int) $request['id']);
        if (!$map) {
            return new \WP_Error('gsm_not_found', 'Map not found.', ['status' => 404]);
        }
        if ($map['status'] === 'published') {
            return true;
        }
        return $this->can_manage();
    }
}
