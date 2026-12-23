<?php

namespace GutenSuiteMap\Database;

use GutenSuiteMap\Schema\CanonicalSchema;

/**
 * Data access for wp_gsm_markers + wp_gsm_marker_terms.
 */
class MarkerRepository
{
    private $wpdb;
    private $markers;
    private $links;
    private $terms;

    public function __construct()
    {
        global $wpdb;
        $this->wpdb = $wpdb;
        $this->markers = $wpdb->prefix . 'gsm_markers';
        $this->links = $wpdb->prefix . 'gsm_marker_terms';
        $this->terms = $wpdb->prefix . 'gsm_terms';
    }

    /**
     * Create a marker on a map. Returns the stored canonical marker.
     */
    public function create(int $mapId, array $input): array
    {
        $marker = (new CanonicalSchema())->normalizeMarker($input);

        $this->wpdb->insert(
            $this->markers,
            [
                'map_id' => $mapId,
                'title' => $marker['title'],
                'lat' => $marker['lat'],
                'lng' => $marker['lng'],
                'pin_json' => wp_json_encode($marker['pin']),
                'popup_json' => wp_json_encode($marker['popup']),
                'meta_json' => wp_json_encode(['tags' => $marker['tags'], 'address' => $marker['address']]),
                'sort_order' => isset($input['sort_order']) ? (int) $input['sort_order'] : 0,
                'created_at' => current_time('mysql'),
            ],
            ['%d', '%s', '%f', '%f', '%s', '%s', '%s', '%d', '%s']
        );

        $marker['id'] = 'm_' . $this->wpdb->insert_id;
        $this->syncTerms((int) $this->wpdb->insert_id, $marker['category_ids'], $marker['tags']);

        return $marker;
    }

    /**
     * All canonical markers for a map (terms joined back in).
     *
     * @return array[]
     */
    public function find_by_map(int $mapId): array
    {
        $rows = $this->wpdb->get_results(
            $this->wpdb->prepare(
                "SELECT m.*, GROUP_CONCAT(
                    CONCAT(t.type, ':', t.id, ':', t.slug)
                    SEPARATOR '|'
                ) AS term_data
                FROM {$this->markers} m
                LEFT JOIN {$this->links} l ON l.marker_id = m.id
                LEFT JOIN {$this->terms} t ON t.id = l.term_id
                WHERE m.map_id = %d
                GROUP BY m.id
                ORDER BY m.sort_order ASC, m.id ASC",
                $mapId
            ),
            ARRAY_A
        ) ?: [];

        return array_map([$this, 'hydrate'], $rows);
    }

    public function get(int $id)
    {
        $row = $this->wpdb->get_row(
            $this->wpdb->prepare("SELECT * FROM {$this->markers} WHERE id = %d", $id),
            ARRAY_A
        );
        return $row ? $this->hydrate($row) : null;
    }
    public function update(int $id, array $input): array
    {
        $existing = $this->get($id);
        if (!$existing) {
            return [];
        }

        $merged = array_merge($existing, $input);
        $marker = (new CanonicalSchema())->normalizeMarker($merged);

        $this->wpdb->update(
            $this->markers,
            [
                'title' => $marker['title'],
                'lat' => $marker['lat'],
                'lng' => $marker['lng'],
                'pin_json' => wp_json_encode($marker['pin']),
                'popup_json' => wp_json_encode($marker['popup']),
                'meta_json' => wp_json_encode(['tags' => $marker['tags'], 'address' => $marker['address']]),
                'sort_order' => isset($merged['sort_order']) ? (int) $merged['sort_order'] : 0,
            ],
            ['id' => $id],
            ['%s', '%f', '%f', '%s', '%s', '%s', '%d'],
            ['%d']
        );

        $marker['id'] = 'm_' . $id;
        $this->syncTerms($id, $marker['category_ids'], $marker['tags']);

        return $marker;
    }

    public function delete(int $id): bool
    {
        $this->wpdb->delete($this->links, ['marker_id' => $id], ['%d']);
        return (bool) $this->wpdb->delete($this->markers, ['id' => $id], ['%d']);
    }

    public function delete_by_map(int $mapId): bool
    {
        $this->wpdb->query(
            $this->wpdb->prepare(
                "DELETE t FROM {$this->links} t
                 INNER JOIN {$this->markers} m ON m.id = t.marker_id
                 WHERE m.map_id = %d",
                $mapId
            )
        );
        return (bool) $this->wpdb->delete($this->markers, ['map_id' => $mapId], ['%d']);
    }

    private function hydrate(array $row): array
    {
        $pin = json_decode((string) ($row['pin_json'] ?? ''), true) ?: [];
        $popup = json_decode((string) ($row['popup_json'] ?? ''), true) ?: [];
        $meta = json_decode((string) ($row['meta_json'] ?? ''), true) ?: [];

        $categoryIds = [];
        $tags = isset($meta['tags']) && is_array($meta['tags']) ? $meta['tags'] : [];

        foreach (array_filter(explode('|', (string) ($row['term_data'] ?? ''))) as $chunk) {
            $parts = explode(':', $chunk);
            if (count($parts) !== 3) {
                continue;
            }
            [$type, $termId, $slug] = $parts;
            if ($type === 'category') {
                $categoryIds[] = (int) $termId;
            } elseif ($type === 'tag' && !in_array($slug, $tags, true)) {
                $tags[] = $slug;
            }
        }

        return [
            'id' => 'm_' . (int) $row['id'],
            'title' => (string) $row['title'],
            'lat' => (float) $row['lat'],
            'lng' => (float) $row['lng'],
            'category_ids' => $categoryIds,
            'tags' => $tags,
            'address' => (string) ($meta['address'] ?? ''),
            'pin' => $pin,
            'popup' => $popup,
            'sort_order' => isset($row['sort_order']) ? (int) $row['sort_order'] : 0,
        ];
    }

    /**
     * Replace the marker's term links: categories by id, tags by slug.
     */
    private function syncTerms(int $markerId, array $categoryIds, array $tags)
    {
        $this->wpdb->delete($this->links, ['marker_id' => $markerId], ['%d']);

        $termIds = array_map('intval', $categoryIds);

        if (!empty($tags)) {
            $placeholders = implode(',', array_fill(0, count($tags), '%s'));
            $slugs = array_values($tags);
            $rows = $this->wpdb->get_results(
                $this->wpdb->prepare(
                    "SELECT id FROM {$this->terms} WHERE type = 'tag' AND slug IN ($placeholders)",
                    $slugs
                ),
                ARRAY_A
            ) ?: [];
            foreach ($rows as $row) {
                $termIds[] = (int) $row['id'];
            }
        }

        foreach (array_unique($termIds) as $termId) {
            if ($termId > 0) {
                $this->wpdb->insert($this->links, ['marker_id' => $markerId, 'term_id' => $termId], ['%d', '%d']);
            }
        }
    }
}
