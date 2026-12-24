<?php

namespace GutenSuiteMap\Api;

use GutenSuiteMap\Database\MapRepository;
use GutenSuiteMap\Database\MarkerRepository;

/**
 * /wp-json/gutensuite-map/v1/{maps/{id}/markers, markers/{id}} endpoints.
 */
class MarkersController {

	const NS = GUTENSUITE_MAP_REST_NAMESPACE;

	private $markers;
	private $maps;

	public function __construct() {
		$this->markers = new MarkerRepository();
		$this->maps    = new MapRepository();
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	public function register_routes() {
		register_rest_route(
			self::NS,
			'/maps/(?P<map_id>\d+)/markers',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'list_markers' ),
					'permission_callback' => array( $this, 'read_permission' ),
				),
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'create_marker' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
			)
		);

		register_rest_route(
			self::NS,
			'/markers/(?P<id>\d+)',
			array(
				array(
					'methods'             => \WP_REST_Server::EDITABLE,
					'callback'            => array( $this, 'update_marker' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
				array(
					'methods'             => \WP_REST_Server::DELETABLE,
					'callback'            => array( $this, 'delete_marker' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
			)
		);
	}

	public function list_markers( $request ) {
		$mapId = (int) $request['map_id'];
		return rest_ensure_response( array( 'markers' => $this->markers->find_by_map( $mapId ) ) );
	}

	public function create_marker( $request ) {
		try {
			$marker = $this->markers->create( (int) $request['map_id'], $request->get_params() );
		} catch ( \InvalidArgumentException $e ) {
			return new \WP_Error( 'gsm_invalid_marker', $e->getMessage(), array( 'status' => 400 ) );
		}

		$response = rest_ensure_response( array( 'marker' => $marker ) );
		$response->set_status( 201 );

		return $response;
	}

	public function update_marker( $request ) {
		try {
			$marker = $this->markers->update( (int) $request['id'], $request->get_params() );
		} catch ( \InvalidArgumentException $e ) {
			return new \WP_Error( 'gsm_invalid_marker', $e->getMessage(), array( 'status' => 400 ) );
		}
		if ( ! $marker ) {
			return new \WP_Error( 'gsm_not_found', 'Marker not found.', array( 'status' => 404 ) );
		}
		return rest_ensure_response( array( 'marker' => $marker ) );
	}

	public function delete_marker( $request ) {
		$ok = $this->markers->delete( (int) $request['id'] );
		if ( ! $ok ) {
			return new \WP_Error( 'gsm_not_found', 'Marker not found.', array( 'status' => 404 ) );
		}
		return rest_ensure_response( array( 'deleted' => true ) );
	}

	public function can_manage() {
		return current_user_can( 'manage_options' );
	}

	public function read_permission( $request ) {
		$map = $this->maps->get( (int) $request['map_id'] );
		if ( ! $map ) {
			return new \WP_Error( 'gsm_not_found', 'Map not found.', array( 'status' => 404 ) );
		}
		return $map['status'] === 'published' || $this->can_manage();
	}
}
