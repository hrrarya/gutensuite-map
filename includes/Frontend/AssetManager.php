<?php

namespace GutenSuiteMap\Frontend;

/**
 * Conditional asset loader.
 *
 * Everything is *registered* early but only *enqueued* by the
 * shortcode handler when a map actually renders, so pages without
 * [gutensuite-map] get 0 KB of plugin assets.
 *
 * Leaflet is webpack-bundled into the frontend chunk (npm leaflet),
 * so one script handle carries the whole map engine.
 */
class AssetManager
{
    const FRONTEND_HANDLE = 'gutensuite-map-frontend';

    public function __construct()
    {
        add_action('wp_enqueue_scripts', [$this, 'register_assets']);
    }

    public function register_assets()
    {
        // Plugin frontend styles (map + filters + list).
        wp_register_style(
            self::FRONTEND_HANDLE,
            GUTENSUITE_MAP_ASSETS_URI . 'css/frontend.css',
            [],
            GUTENSUITE_MAP_VERSION
        );

        // Engine: adapter + OSM Leaflet driver (leaflet bundled inside).
        wp_register_script(
            self::FRONTEND_HANDLE,
            GUTENSUITE_MAP_ASSETS_URI . 'js/gutensuite-map.frontend.min.js',
            [],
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
        wp_enqueue_style(self::FRONTEND_HANDLE);
        wp_enqueue_script(self::FRONTEND_HANDLE);

        wp_localize_script(
            self::FRONTEND_HANDLE,
            'gutensuiteMapFrontend',
            [
                'restUrl' => esc_url_raw(rest_url(GUTENSUITE_MAP_REST_NAMESPACE . '/')),
            ]
        );
    }
}
