<?php
/*
 * Plugin Name:		Gutensuite Map
 * Plugin URI:		
 * Description:		A great plugin!
 * Version:			1.00
 * Author:			Hridoy Mozumder
 * Author URI:		
 * License:			GPL-3.0+
 * License URI:		http://www.gnu.org/licenses/gpl-3.0.txt
 * Author URI:		
 * Text Domain:		gutensuite-map
 * Domain Path:		/languages
 */

if (!defined('ABSPATH')) {
    exit();
}

if (file_exists(dirname(__FILE__) . '/vendor/autoload.php')) {
    require_once dirname(__FILE__) . '/vendor/autoload.php';
}

if (!class_exists('GutenSuiteMap')) {
    final class GutenSuiteMap
    {
        private function __construct()
        {
            $this->define_constants();
            register_activation_hook(__FILE__, [$this, 'activate']);
            register_deactivation_hook(__FILE__, [$this, 'deactivate']);
            add_action('init', [$this, 'on_plugins_loaded']);
            add_action('gutensuite_map_loaded', [$this, 'init_plugin']);
        }


        public static function init()
        {
            static $instance = false;

            if (!$instance) {
                $instance = new self();
            }

            return $instance;
        }
        public function define_constants()
        {
            /**
             * Defines CONSTANTS for Whole plugins.
             */
            define('GUTENSUITE_MAP_SLUG', 'gutensuite-map');
            define('GUTENSUITE_MAP_PLUGIN_ROOT_URI', plugins_url('/', __FILE__));
            define('GUTENSUITE_MAP_ROOT_DIR_PATH', plugin_dir_path(__FILE__));
            define('GUTENSUITE_MAP_ASSETS_DIR_PATH', GUTENSUITE_MAP_ROOT_DIR_PATH . 'assets/');
            define('GUTENSUITE_MAP_ASSETS_URI', GUTENSUITE_MAP_PLUGIN_ROOT_URI . 'assets/');
        }


        public function on_plugins_loaded()
        {
            do_action('gutensuite_map_loaded');
        }

        /**
         * Initialize the plugin
         *
         * @return void
         */
        public function init_plugin()
        {
            if (is_admin()) {
                new GutenSuiteMap\Admin();
            }
        }


        public function load_textdomain()
        {
            // load_plugin_textdomain('betterlinks', false, dirname(plugin_basename(__FILE__)) . '/languages/');
        }


        public function activate(){}
        public function deactivate()
        {
            // new BetterLinks\Uninstall();
        }
    }
}

/**
 * Initializes the main plugin
 *
 * @return \GutenSuiteMap
 */
if (!function_exists('GutenSuiteMap_Start')) {
    function GutenSuiteMap_Start()
    {
        return GutenSuiteMap::init();

    }
}

// Plugin Start
GutenSuiteMap_Start();