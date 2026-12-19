<?php

namespace GutenSuiteMap\Api;

use GutenSuiteMap\Database\TermRepository;

/**
 * /wp-json/gutensuite-map/v1/terms endpoints (categories + tags).
 */
class TermsController
{
    const NS = GUTENSUITE_MAP_REST_NAMESPACE;

    private $terms;

    public function __construct()
    {
        $this->terms = new TermRepository();
        add_action('rest_api_init', [$this, 'register_routes']);
    }

    public function register_routes()
    {
        register_rest_route(self::NS, '/terms', [
            [
                'methods' => \WP_REST_Server::READABLE,
                'callback' => [$this, 'list_terms'],
                'permission_callback' => '__return_true',
                'args' => [
                    'type' => ['type' => 'string', 'enum' => ['', 'category', 'tag'], 'default' => ''],
                ],
            ],
            [
                'methods' => \WP_REST_Server::CREATABLE,
                'callback' => [$this, 'create_term'],
                'permission_callback' => [$this, 'can_manage'],
                'args' => [
                    'name' => ['type' => 'string', 'required' => true],
                    'type' => ['type' => 'string', 'enum' => ['category', 'tag'], 'default' => 'category'],
                ],
            ],
        ]);

        register_rest_route(self::NS, '/terms/(?P<id>\d+)', [
            [
                'methods' => \WP_REST_Server::EDITABLE,
                'callback' => [$this, 'update_term'],
                'permission_callback' => [$this, 'can_manage'],
            ],
            [
                'methods' => \WP_REST_Server::DELETABLE,
                'callback' => [$this, 'delete_term'],
                'permission_callback' => [$this, 'can_manage'],
            ],
        ]);
    }

    public function list_terms($request)
    {
        $type = (string) $request->get_param('type');
        return rest_ensure_response(['terms' => $this->terms->find($type)]);
    }

    public function create_term($request)
    {
        $result = $this->terms->create($request->get_params());
        if (isset($result['error'])) {
            $code = 'gsm_' . $result['error'];
            $status = $result['error'] === 'not_found' ? 404 : ($result['error'] === 'duplicate_slug' ? 409 : 400);
            return new \WP_Error($code, $result['error'], ['status' => $status]);
        }

        $response = rest_ensure_response(['term' => $result]);
        $response->set_status(201);

        return $response;
    }

    public function update_term($request)
    {
        $result = $this->terms->update((int) $request['id'], $request->get_params());
        if (isset($result['error'])) {
            return new \WP_Error('gsm_' . $result['error'], $result['error'], ['status' => 404]);
        }
        return rest_ensure_response(['term' => $result]);
    }

    public function delete_term($request)
    {
        $ok = $this->terms->delete((int) $request['id']);
        if (!$ok) {
            return new \WP_Error('gsm_not_found', 'Term not found.', ['status' => 404]);
        }
        return rest_ensure_response(['deleted' => true]);
    }

    public function can_manage()
    {
        return current_user_can('manage_options');
    }
}
