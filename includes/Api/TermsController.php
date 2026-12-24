<?php

namespace GutenSuiteMap\Api;

use GutenSuiteMap\Database\TermRepository;

/**
 * /wp-json/gutensuite-map/v1/terms endpoints (categories + tags).
 */
class TermsController {

	const NS = GUTENSUITE_MAP_REST_NAMESPACE;

	private $terms;

	public function __construct() {
		$this->terms = new TermRepository();
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	public function register_routes() {
		register_rest_route(
			self::NS,
			'/terms',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'list_terms' ),
					'permission_callback' => '__return_true',
					'args'                => array(
						'type' => array(
							'type'    => 'string',
							'enum'    => array( '', 'category', 'tag' ),
							'default' => '',
						),
					),
				),
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'create_term' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'name' => array(
							'type'     => 'string',
							'required' => true,
						),
						'type' => array(
							'type'    => 'string',
							'enum'    => array( 'category', 'tag' ),
							'default' => 'category',
						),
					),
				),
			)
		);

		register_rest_route(
			self::NS,
			'/terms/(?P<id>\d+)',
			array(
				array(
					'methods'             => \WP_REST_Server::EDITABLE,
					'callback'            => array( $this, 'update_term' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
				array(
					'methods'             => \WP_REST_Server::DELETABLE,
					'callback'            => array( $this, 'delete_term' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
			)
		);
	}

	public function list_terms( $request ) {
		$type = (string) $request->get_param( 'type' );
		return rest_ensure_response( array( 'terms' => $this->terms->find( $type ) ) );
	}

	public function create_term( $request ) {
		$result = $this->terms->create( $request->get_params() );
		if ( isset( $result['error'] ) ) {
			$code   = 'gsm_' . $result['error'];
			$status = $result['error'] === 'not_found' ? 404 : ( $result['error'] === 'duplicate_slug' ? 409 : 400 );
			return new \WP_Error( $code, $result['error'], array( 'status' => $status ) );
		}

		$response = rest_ensure_response( array( 'term' => $result ) );
		$response->set_status( 201 );

		return $response;
	}

	public function update_term( $request ) {
		$result = $this->terms->update( (int) $request['id'], $request->get_params() );
		if ( isset( $result['error'] ) ) {
			return new \WP_Error( 'gsm_' . $result['error'], $result['error'], array( 'status' => 404 ) );
		}
		return rest_ensure_response( array( 'term' => $result ) );
	}

	public function delete_term( $request ) {
		$ok = $this->terms->delete( (int) $request['id'] );
		if ( ! $ok ) {
			return new \WP_Error( 'gsm_not_found', 'Term not found.', array( 'status' => 404 ) );
		}
		return rest_ensure_response( array( 'deleted' => true ) );
	}

	public function can_manage() {
		return current_user_can( 'manage_options' );
	}
}
