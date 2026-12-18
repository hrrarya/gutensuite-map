<?php

namespace GutenSuiteMap\Frontend;

/**
 * Conditional asset loader. Placeholder — Leaflet CSS/JS and plugin
 * frontend scripts enqueue only on pages containing the shortcode
 * (Phase 4, Task 4.1).
 */
class AssetManager
{
    public function __construct()
    {
        add_action('wp_enqueue_scripts', [$this, 'register_assets']);
    }

    public function register_assets()
    {
        wp_register_style(
            'gutensuite-map-leaflet',
            GUTENSUITE_MAP_ASSETS_URI . 'lib/leaflet/leaflet.css',
            [],
            '1.9.4'
        );
        wp_register_script(
            'gutensuite-map-leaflet',
            GUTENSUITE_MAP_ASSETS_URI . 'lib/leaflet/leaflet.js',
            [],
            '1.9.4',
            true
        );
    }
}
