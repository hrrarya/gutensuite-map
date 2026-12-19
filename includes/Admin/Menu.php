<?php

namespace GutenSuiteMap\Admin;

class Menu
{
    /**
     * Register the top-level plugin menu.
     */
    public function __construct()
    {
        add_action('admin_menu', [$this, 'admin_menu']);
    }

    public function admin_menu()
    {
        add_menu_page(
            'GutenSuite Map',
            'GutenSuite Map',
            'manage_options',
            'gutensuite-map',
            [$this, 'load_main_template'],
            'dashicons-location-alt',
            26
        );
    }

    public function load_main_template()
    {
        echo '<div id="gutensuite-map-body" class="gutensuite-map-body"></div>';
    }
}
