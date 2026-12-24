<?php

namespace GutenSuiteMap\Admin;

class Assets {

	private $pages = array( 'toplevel_page_gutensuite-map' );

	public function __construct() {
		add_action( 'admin_enqueue_scripts', array( $this, 'plugin_scripts' ) );
	}

	public function plugin_scripts( $hook ) {
		if ( ! in_array( $hook, $this->pages, true ) ) {
			return;
		}

		$assetFile = GUTENSUITE_MAP_ASSETS_DIR_PATH . 'js/gutensuite-map.core.min.asset.php';
		if ( ! file_exists( $assetFile ) ) {
			return;
		}

		$dependencies = include $assetFile;

		// Webpack-extracted CSS (leaflet stylesheet imported by MarkerCanvas).
		$builtCss = GUTENSUITE_MAP_ASSETS_URI . 'js/gutensuite-map.core.min.css';
		if ( file_exists( GUTENSUITE_MAP_ASSETS_DIR_PATH . 'js/gutensuite-map.core.min.css' ) ) {
			wp_enqueue_style(
				'gutensuite-map-core',
				$builtCss,
				array(),
				$dependencies['version']
			);
		}

		wp_enqueue_style(
			'gutensuite-map-admin',
			GUTENSUITE_MAP_ASSETS_URI . 'css/gutensuite-map.css',
			array(),
			GUTENSUITE_MAP_VERSION
		);

		wp_enqueue_script(
			'gutensuite-map',
			GUTENSUITE_MAP_ASSETS_URI . 'js/gutensuite-map.core.min.js',
			array_merge( $dependencies['dependencies'] ?? array(), array( 'regenerator-runtime' ) ),
			$dependencies['version'],
			true
		);

		wp_localize_script(
			'gutensuite-map',
			'gutensuiteMapAdmin',
			array(
				'restUrl'   => esc_url_raw( rest_url( GUTENSUITE_MAP_REST_NAMESPACE . '/' ) ),
				'restNonce' => wp_create_nonce( 'wp_rest' ),
				'providers' => \GutenSuiteMap\Providers\ProviderRegistry::instance()->toChoices(),
			)
		);
	}
}
