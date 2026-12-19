<?php

namespace GutenSuiteMap\Database;

use GutenSuiteMap\Schema\CanonicalSchema;

/**
 * Data access for wp_gsm_maps. All queries prepared.
 */
class MapRepository
{
    private $wpdb;
    private $table;

    public function __construct()
    {
        global $wpdb;
        $this->wpdb = $wpdb;
        $this->table = $wpdb->prefix . 'gsm_maps';
    }

    /**
     * Create a map row from a canonical-ish payload.
     *
     * @return int New map id.
     */
    public function create(array $input): int
    {
        $schema = (new CanonicalSchema())->normalize(array_merge($input, ['map_id' => 0]));

        $this->wpdb->insert(
            $this->table,
            [
                'title' => sanitize_text_field((string) ($input['title'] ?? '')),
                'provider' => $schema['provider'],
                'schema_version' => CanonicalSchema::VERSION,
                'config_json' => wp_json_encode($this->stripMarkerIds($schema)),
                'status' => 'published',
                'created_at' => current_time('mysql'),
                'updated_at' => current_time('mysql'),
            ],
            ['%s', '%s', '%s', '%s', '%s', '%s', '%s']
        );

        return (int) $this->wpdb->insert_id;
    }

    /**
     * Fetch one map (config decoded), or null.
     *
     * @return array|null
     */
    public function get(int $id)
    {
        $row = $this->wpdb->get_row(
            $this->wpdb->prepare("SELECT * FROM {$this->table} WHERE id = %d", $id),
            ARRAY_A
        );

        if (!$row) {
            return null;
        }

        return $this->hydrate($row);
    }

    /**
     * List maps. Pass status '' for all (admin context).
     *
     * @return array[]
     */
    public function find(string $status = 'published'): array
    {
        $sql = "SELECT * FROM {$this->table}";
        $params = [];
        if ($status !== '') {
            $sql .= ' WHERE status = %s';
            $params[] = $status;
        }
        $sql .= ' ORDER BY id DESC';

        $rows = $params
            ? $this->wpdb->get_results($this->wpdb->prepare($sql, $params), ARRAY_A)
            : $this->wpdb->get_results($sql, ARRAY_A);

        return array_map([$this, 'hydrate'], $rows ?: []);
    }

    /**
     * Update title/config/provider. Re-normalizes the payload.
     *
     * @return bool
     */
    public function update(int $id, array $input): bool
    {
        $existing = $this->get($id);
        if (!$existing) {
            return false;
        }

        $merged = array_merge($existing, $input);
        $schema = (new CanonicalSchema())->normalize($merged);

        $result = $this->wpdb->update(
            $this->table,
            [
                'title' => sanitize_text_field((string) ($merged['title'] ?? $existing['title'])),
                'provider' => $schema['provider'],
                'config_json' => wp_json_encode($this->stripMarkerIds($schema)),
                'updated_at' => current_time('mysql'),
            ],
            ['id' => $id],
            ['%s', '%s', '%s', '%s'],
            ['%d']
        );

        return $result !== false;
    }

    /**
     * Set published/draft status.
     */
    public function set_status(int $id, string $status): bool
    {
        $result = $this->wpdb->update(
            $this->table,
            ['status' => $status, 'updated_at' => current_time('mysql')],
            ['id' => $id],
            ['%s', '%s'],
            ['%d']
        );
        return $result !== false;
    }

    /**
     * Delete a map and cascade to its markers + marker-term links.
     */
    public function delete(int $id): bool
    {
        $markerTable = $this->wpdb->prefix . 'gsm_markers';
        $linkTable = $this->wpdb->prefix . 'gsm_marker_terms';

        $this->wpdb->query(
            $this->wpdb->prepare(
                "DELETE t FROM {$linkTable} t
                 INNER JOIN {$markerTable} m ON m.id = t.marker_id
                 WHERE m.map_id = %d",
                $id
            )
        );
        $this->wpdb->delete($markerTable, ['map_id' => $id], ['%d']);

        return (bool) $this->wpdb->delete($this->table, ['id' => $id], ['%d']);
    }

    private function hydrate(array $row): array
    {
        $config = json_decode((string) $row['config_json'], true) ?: [];

        return [
            'id' => (int) $row['id'],
            'title' => (string) $row['title'],
            'provider' => (string) $row['provider'],
            'schema_version' => (string) $row['schema_version'],
            'status' => (string) $row['status'],
            'created_at' => (string) $row['created_at'],
            'updated_at' => (string) $row['updated_at'],
            'config' => $config,
        ];
    }

    /**
     * The maps table stores the map-level config; markers live in
     * their own table so the persisted config must not carry them.
     */
    private function stripMarkerIds(array $schema): array
    {
        unset($schema['markers'], $schema['map_id']);
        return $schema;
    }
}
