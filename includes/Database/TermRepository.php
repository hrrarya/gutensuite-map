<?php

namespace GutenSuiteMap\Database;

/**
 * Data access for wp_gsm_terms (categories + tags).
 */
class TermRepository
{
    const TYPES = ['category', 'tag'];

    private $wpdb;
    private $table;
    private $links;

    public function __construct()
    {
        global $wpdb;
        $this->wpdb = $wpdb;
        $this->table = $wpdb->prefix . 'gsm_terms';
        $this->links = $wpdb->prefix . 'gsm_marker_terms';
    }

    public function create(array $input): array
    {
        $name = sanitize_text_field((string) ($input['name'] ?? ''));
        $type = in_array($input['type'] ?? '', self::TYPES, true) ? $input['type'] : 'category';
        if ($name === '') {
            return ['error' => 'name_required'];
        }

        $slug = isset($input['slug']) && $input['slug'] !== ''
            ? sanitize_title($input['slug'])
            : sanitize_title($name);

        $existing = $this->find_by_slug($slug, $type);
        if ($existing) {
            return ['error' => 'duplicate_slug', 'term' => $existing];
        }

        $pin = (array) ($input['default_pin_json'] ?? []);

        $this->wpdb->insert(
            $this->table,
            [
                'name' => $name,
                'slug' => $slug,
                'type' => $type,
                'default_pin_json' => $pin ? wp_json_encode($pin) : null,
            ],
            ['%s', '%s', '%s', $pin ? '%s' : null]
        );

        return $this->get((int) $this->wpdb->insert_id) ?? ['error' => 'insert_failed'];
    }

    public function get(int $id)
    {
        $row = $this->wpdb->get_row(
            $this->wpdb->prepare("SELECT * FROM {$this->table} WHERE id = %d", $id),
            ARRAY_A
        );
        return $row ? $this->hydrate($row) : null;
    }

    public function find_by_slug(string $slug, string $type)
    {
        $row = $this->wpdb->get_row(
            $this->wpdb->prepare(
                "SELECT * FROM {$this->table} WHERE slug = %s AND type = %s",
                $slug,
                $type
            ),
            ARRAY_A
        );
        return $row ? $this->hydrate($row) : null;
    }

    /**
     * All terms, optionally filtered by type, each with marker usage count.
     *
     * @return array[]
     */
    public function find(string $type = ''): array
    {
        $sql = "SELECT t.*, (SELECT COUNT(*) FROM {$this->links} l WHERE l.term_id = t.id) AS marker_count
                FROM {$this->table} t";
        $params = [];
        if ($type !== '') {
            $sql .= ' WHERE t.type = %s';
            $params[] = $type;
        }
        $sql .= ' ORDER BY t.type ASC, t.name ASC';

        $rows = $params
            ? $this->wpdb->get_results($this->wpdb->prepare($sql, $params), ARRAY_A)
            : $this->wpdb->get_results($sql, ARRAY_A);

        return array_map([$this, 'hydrate'], $rows ?: []);
    }

    public function update(int $id, array $input): array
    {
        $existing = $this->get($id);
        if (!$existing) {
            return ['error' => 'not_found'];
        }

        $name = isset($input['name']) ? sanitize_text_field((string) $input['name']) : $existing['name'];
        $slug = isset($input['slug']) && $input['slug'] !== '' ? sanitize_title($input['slug']) : $existing['slug'];

        $dupe = $this->find_by_slug($slug, $existing['type']);
        if ($dupe && (int) $dupe['id'] !== $id) {
            return ['error' => 'duplicate_slug'];
        }

        $data = ['name' => $name, 'slug' => $slug];
        if (array_key_exists('default_pin_json', $input)) {
            $pin = (array) $input['default_pin_json'];
            $data['default_pin_json'] = $pin ? wp_json_encode($pin) : null;
        }

        $this->wpdb->update($this->table, $data, ['id' => $id]);

        return $this->get($id) ?? ['error' => 'update_failed'];
    }

    public function delete(int $id): bool
    {
        $this->wpdb->delete($this->links, ['term_id' => $id], ['%d']);
        return (bool) $this->wpdb->delete($this->table, ['id' => $id], ['%d']);
    }

    private function hydrate(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'slug' => (string) $row['slug'],
            'type' => (string) $row['type'],
            'default_pin' => json_decode((string) ($row['default_pin_json'] ?? ''), true) ?: null,
            'marker_count' => isset($row['marker_count']) ? (int) $row['marker_count'] : 0,
        ];
    }
}
