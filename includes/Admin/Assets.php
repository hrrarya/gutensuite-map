<?php

namespace GutenSuiteMap\Admin;

class Assets {
    private $pages = ['settings_page_gutensuite-map'];
    public function __construct() {
        add_action('admin_enqueue_scripts', [$this, 'plugin_scripts']);
    }

    public function plugin_scripts($hook) {
        if( in_array($hook, $this->pages) ){
            $dependencies = include_once GUTENSUITE_MAP_ASSETS_DIR_PATH . 'js/gutensuite-map.core.min.asset.php';
            wp_enqueue_style('gutensuite-map-admin', GUTENSUITE_MAP_ASSETS_URI . 'css/gutensuite-map.css', [], $dependencies['version'], 'all');
            wp_enqueue_script(
                'gutensuite-map',
                GUTENSUITE_MAP_ASSETS_URI . 'js/gutensuite-map.core.min.js',
                array_merge($dependencies['dependencies'], ['regenerator-runtime']),
                $dependencies['version'],
                true
            );
        }
    }
}