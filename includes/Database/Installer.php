<?php

namespace GutenSuiteMap\Database;

/**
 * Creates the plugin's custom tables on activation.
 *
 * Tables are created via dbDelta() and tracked with the
 * `gutensuite_map_db_version` option so future migrations can run
 * on upgrade.
 */
class Installer
{
    /**
     * Create all plugin tables.
     *
     * @return void
     */
    public static function install()
    {
        global $wpdb;

        require_once ABSPATH . 'wp-admin/includes/upgrade.php';

        $charset_collate = $wpdb->get_charset_collate();
        $prefix = $wpdb->prefix . 'gsm_';

        $maps = "CREATE TABLE {$prefix}maps (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            title VARCHAR(191) NOT NULL DEFAULT '',
            provider VARCHAR(64) NOT NULL DEFAULT 'osm_leaflet',
            schema_version VARCHAR(32) NOT NULL DEFAULT '1.0.0',
            config_json LONGTEXT NULL,
            status VARCHAR(32) NOT NULL DEFAULT 'published',
            created_at DATETIME NOT NULL DEFAULT '1970-01-01 00:00:00',
            updated_at DATETIME NOT NULL DEFAULT '1970-01-01 00:00:00',
            PRIMARY KEY  (id),
            KEY provider (provider),
            KEY status (status)
        ) {$charset_collate};";

        $markers = "CREATE TABLE {$prefix}markers (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            map_id BIGINT UNSIGNED NOT NULL,
            title VARCHAR(191) NOT NULL DEFAULT '',
            lat DECIMAL(10, 7) NOT NULL DEFAULT 0,
            lng DECIMAL(10, 7) NOT NULL DEFAULT 0,
            pin_json LONGTEXT NULL,
            popup_json LONGTEXT NULL,
            meta_json LONGTEXT NULL,
            sort_order INT UNSIGNED NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT '1970-01-01 00:00:00',
            PRIMARY KEY  (id),
            KEY map_id (map_id),
            KEY lat (lat),
            KEY lng (lng),
            KEY sort_order (sort_order)
        ) {$charset_collate};";

        $terms = "CREATE TABLE {$prefix}terms (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(191) NOT NULL DEFAULT '',
            slug VARCHAR(191) NOT NULL DEFAULT '',
            type VARCHAR(32) NOT NULL DEFAULT 'category',
            default_pin_json LONGTEXT NULL,
            PRIMARY KEY  (id),
            KEY slug (slug),
            KEY type (type)
        ) {$charset_collate};";

        $marker_terms = "CREATE TABLE {$prefix}marker_terms (
            marker_id BIGINT UNSIGNED NOT NULL,
            term_id BIGINT UNSIGNED NOT NULL,
            PRIMARY KEY  (marker_id, term_id),
            KEY term_id (term_id)
        ) {$charset_collate};";

        dbDelta($maps);
        dbDelta($markers);
        dbDelta($terms);
        dbDelta($marker_terms);
    }

    /**
     * Run pending migrations when the stored DB version is behind
     * the code version. Data is never dropped here.
     *
     * @return void
     */
    public static function maybe_upgrade()
    {
        $stored = get_option('gutensuite_map_db_version', '0.0.0');
        if (version_compare($stored, GUTENSUITE_MAP_DB_VERSION, '<')) {
            self::install();
            update_option('gutensuite_map_db_version', GUTENSUITE_MAP_DB_VERSION);
        }
    }
}
