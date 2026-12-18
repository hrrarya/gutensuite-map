<?php

namespace GutenSuiteMap\Frontend;

/**
 * Conditional asset loader.
 *
 * Everything is *registered* early but only *enqueued* by the
 * shortcode handler when a map actually renders, so pages without
 * [gutensuite-map] get 0 KB of plugin assets.
 */
class AssetManager
{
    public function __construct()
    {
        add_action('wp_enqueue_scripts', [$this, 'register_assets']);
    }

    public function register_assets()
    {
        // Bundled Leaflet.
        wp_register_style(
            'gutensuite-map-leaflet',
            GUTENSUITE_MAP_ASSETS_URI . 'lib/leaflet/leaflet.css',
            [],
            GUTENSUITE_MAP_VERSION
        );
        wp_register_script(
            'gutensuite-map-leaflet',
            GUTENSUITE_MAP_ASSETS_URI . 'lib/leaflet/leaflet.js',
            [],
            GUTENSUITE_MAP_VERSION,
            true
        );

        // Plugin frontend engine.
        wp_register_style(
            'gutensuite-map-frontend',
            GUTENSUITE_MAP_ASSETS_URI . 'css/frontend.css',
            [],
            GUTENSUITE_MAP_VERSION
        );
        wp_register_script(
            'gutensuite-map-frontend',
            GUTENSUITE_MAP_ASSETS_URI . 'js/gutensuite-map.frontend.min.js',
            ['gutensuite-map-leaflet'],
            GUTENSUITE_MAP_VERSION,
            true
        );
    }

    /**
     * Enqueue everything needed for a rendered map. Called by the
     * shortcode handler at render time.
     *
     * @return void
     */
    public static function enqueue_map_assets()
    {
        wp_enqueue_style('gutensuite-map-leaflet');
        wp_enqueue_style('gutensuite-map-frontend');
        wp_enqueue_script('gutensuite-map-leaflet');
        wp_enqueue_script('gutensuite-map-frontend');

        wp_localize_script(
            'gutensuite-map-frontend',
            'gutensuiteMapFrontend',
            [
                'restUrl' => esc_url_raw(rest_url(GUTENSUITE_MAP_REST_NAMESPACE . '/')),
            ]
        );
    }
}
