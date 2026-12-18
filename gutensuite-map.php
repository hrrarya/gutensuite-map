<?php
/*
 * Plugin Name:     Gutensuite Map
 * Plugin URI:
 * Description:     Provider-agnostic WordPress mapping plugin. OpenStreetMap (Leaflet) first.
 * Version:         1.0.0
 * Author:           Hridoy Mozumder
 * Author URI:
 * License:         GPL-3.0+
 * License URI:     http://www.gnu.org/licenses/gpl-3.0.txt
 * Text Domain:     gutensuite-map
 * Domain Path:     /languages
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
        private static $instance = false;

        private function __construct()
        {
            $this->define_constants();
            register_activation_hook(__FILE__, [$this, 'activate']);
            register_deactivation_hook(__FILE__, [$this, 'deactivate']);
            add_action('init', [$this, 'on_init']);
            add_action('gutensuite_map_loaded', [$this, 'init_plugin']);
            add_action('init', [$this, 'maybe_upgrade_db']);
        }

        public static function init()
        {
            if (!self::$instance) {
                self::$instance = new self();
            }
            return self::$instance;
        }

        private function define_constants()
        {
            define('GUTENSUITE_MAP_SLUG', 'gutensuite-map');
            define('GUTENSUITE_MAP_VERSION', '1.0.0');
            define('GUTENSUITE_MAP_DB_VERSION', '1.0.0');
            define('GUTENSUITE_MAP_PLUGIN_ROOT_URI', plugins_url('/', __FILE__));
            define('GUTENSUITE_MAP_ROOT_DIR_PATH', plugin_dir_path(__FILE__));
            define('GUTENSUITE_MAP_ASSETS_DIR_PATH', GUTENSUITE_MAP_ROOT_DIR_PATH . 'assets/');
            define('GUTENSUITE_MAP_ASSETS_URI', GUTENSUITE_MAP_PLUGIN_ROOT_URI . 'assets/');
            define('GUTENSUITE_MAP_REST_NAMESPACE', 'gutensuite-map/v1');
        }

        public function on_init()
        {
            do_action('gutensuite_map_loaded');
        }

        public function init_plugin()
        {
            if (is_admin()) {
                new GutenSuiteMap\Admin();
            }
            if (!is_admin()) {
                new GutenSuiteMap\Frontend();
            }

            new GutenSuiteMap\Api\Api();

            $registry = GutenSuiteMap\Providers\ProviderRegistry::instance();
            $registry->register(new GutenSuiteMap\Providers\OsmLeafletProvider());
            do_action('gutensuite_map_register_providers', $registry);
        }

        public function maybe_upgrade_db()
        {
            GutenSuiteMap\Database\Installer::maybe_upgrade();
        }

        public function load_textdomain()
        {
            load_plugin_textdomain('gutensuite-map', false, dirname(plugin_basename(__FILE__)) . '/languages/');
        }

        public function activate()
        {
            GutenSuiteMap\Database\Installer::install();
            update_option('gutensuite_map_db_version', GUTENSUITE_MAP_DB_VERSION);
        }

        public function deactivate()
        {
            // Data is intentionally preserved on deactivation.
        }
    }
}

if (!function_exists('GutenSuiteMap_Start')) {
    function GutenSuiteMap_Start()
    {
        return GutenSuiteMap::init();
    }
}

GutenSuiteMap_Start();
