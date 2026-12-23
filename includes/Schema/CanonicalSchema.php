<?php

namespace GutenSuiteMap\Schema;

/**
 * Validates and normalizes any input payload into the Canonical
 * Provider Schema v1.0.0, filling defaults and rejecting malformed
 * coordinates.
 */
class CanonicalSchema
{
    const VERSION = '1.0.0';

    const PIN_SHAPES = ['teardrop', 'circle', 'square', 'pill'];
    const LAYOUT_MODES = ['map', 'list', 'split'];
    const FILTER_SIDES = ['left', 'right'];

    /**
     * Normalize a raw map payload into the strict canonical structure.
     *
     * @param array $input Raw payload (DB row + decoded config, or request body).
     * @return array Strict Canonical Schema v1.0.0.
     * @throws \InvalidArgumentException When coordinates are out of range.
     */
    public function normalize(array $input): array
    {
        $schema = [
            'schema_version' => self::VERSION,
            'map_id' => isset($input['map_id']) ? (int) $input['map_id'] : 0,
            'provider' => isset($input['provider']) && $input['provider'] !== '' ? (string) $input['provider'] : 'osm_leaflet',
            'provider_config' => $this->normalizeProviderConfig($input),
            'viewport' => $this->normalizeViewport($input),
            'layout' => $this->normalizeLayout($input),
            'controls' => $this->normalizeControls($input),
            'markers' => [],
        ];

        foreach ((array) ($input['markers'] ?? []) as $marker) {
            $schema['markers'][] = $this->normalizeMarker($marker);
        }

        return $schema;
    }

    private function normalizeProviderConfig(array $input): array
    {
        $cfg = (array) ($input['provider_config'] ?? []);
        $tileStyle = isset($cfg['tile_style']) && $cfg['tile_style'] !== '' ? (string) $cfg['tile_style'] : 'osm_standard';

        return [
            'tile_style' => $tileStyle,
            'custom_tile_url' => isset($cfg['custom_tile_url']) ? esc_url_raw((string) $cfg['custom_tile_url']) : '',
            'attribution' => isset($cfg['attribution']) && $cfg['attribution'] !== ''
                ? (string) $cfg['attribution']
                : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        ];
    }

    private function normalizeViewport(array $input): array
    {
        $vp = (array) ($input['viewport'] ?? []);
        $center = (array) ($vp['center'] ?? []);

        $lat = isset($center['lat']) ? (float) $center['lat'] : 23.8103;
        $lng = isset($center['lng']) ? (float) $center['lng'] : 90.4125;

        if ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
            throw new \InvalidArgumentException(
                sprintf('Invalid coordinates: lat=%s lng=%s. lat must be within [-90, 90], lng within [-180, 180].', $lat, $lng)
            );
        }

        $zoom = isset($vp['zoom']) ? max(1, min(19, (int) $vp['zoom'])) : 13;
        $minZoom = isset($vp['min_zoom']) ? max(1, min(19, (int) $vp['min_zoom'])) : 2;
        $maxZoom = isset($vp['max_zoom']) ? max($minZoom, min(19, (int) $vp['max_zoom'])) : 19;
        $zoom = max($minZoom, min($maxZoom, $zoom));

        return [
            'center' => ['lat' => $lat, 'lng' => $lng],
            'zoom' => $zoom,
            'min_zoom' => $minZoom,
            'max_zoom' => $maxZoom,
            'fit_bounds' => !empty($vp['fit_bounds']),
            'padding_px' => array_slice(array_map('intval', (array) ($vp['padding_px'] ?? [32, 32])), 0, 2) ?: [32, 32],
        ];
    }

    private function normalizeLayout(array $input): array
    {
        $layout = (array) ($input['layout'] ?? []);
        $tokens = (array) ($layout['theme_tokens'] ?? []);

        $mode = isset($layout['mode']) && in_array($layout['mode'], self::LAYOUT_MODES, true) ? $layout['mode'] : 'split';
        $panel = isset($layout['filter_panel']) && in_array($layout['filter_panel'], self::FILTER_SIDES, true) ? $layout['filter_panel'] : 'left';
        $height = isset($layout['height']) ? (string) $layout['height'] : '480px';

        return [
            'height' => $height,
            'mode' => $mode,
            'filter_panel' => $panel,
            'theme_tokens' => array_merge($this->defaultTokens(), $this->sanitizeTokens($tokens)),
        ];
    }

    private function defaultTokens(): array
    {
        return [
            '--gsm-accent' => '#2563eb',
            '--gsm-surface' => '#ffffff',
            '--gsm-radius' => '10px',
        ];
    }

    private function sanitizeTokens(array $tokens): array
    {
        $clean = [];
        foreach ($tokens as $key => $value) {
            $key = (string) $key;
            if (strpos($key, '--gsm-') === 0 && $key === filter_var($key, FILTER_SANITIZE_FULL_SPECIAL_CHARS)) {
                $clean[$key] = (string) $value;
            }
        }
        return $clean;
    }

    private function normalizeControls(array $input): array
    {
        $controls = (array) ($input['controls'] ?? []);

        return [
            'zoom' => !isset($controls['zoom']) || (bool) $controls['zoom'],
            'fullscreen' => !empty($controls['fullscreen']),
            'search' => !empty($controls['search']),
            // Clustering ships in v1.1; schema ships the flag now, default off.
            'clustering' => !empty($controls['clustering']),
        ];
    }

    /**
     * Normalize a single marker entry.
     *
     * @throws \InvalidArgumentException When marker coordinates are out of range.
     */
    public function normalizeMarker(array $marker): array
    {
        $lat = isset($marker['lat']) ? (float) $marker['lat'] : 0.0;
        $lng = isset($marker['lng']) ? (float) $marker['lng'] : 0.0;

        if ($marker !== [] && ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180)) {
            throw new \InvalidArgumentException(
                sprintf('Invalid marker coordinates: lat=%s lng=%s.', $lat, $lng)
            );
        }

        $pin = (array) ($marker['pin'] ?? []);
        $popup = (array) ($marker['popup'] ?? []);

        $shape = isset($pin['shape']) && in_array($pin['shape'], self::PIN_SHAPES, true) ? $pin['shape'] : 'teardrop';

        return [
            'id' => isset($marker['id']) && $marker['id'] !== '' ? (string) $marker['id'] : uniqid('m_'),
            'title' => isset($marker['title']) ? sanitize_text_field((string) $marker['title']) : '',
            'address' => isset($marker['address']) ? sanitize_text_field((string) $marker['address']) : '',
            'lat' => $lat,
            'lng' => $lng,
            'category_ids' => array_values(array_filter(array_map('intval', (array) ($marker['category_ids'] ?? [])))),
            'tags' => array_values(array_filter(array_map('sanitize_key', (array) ($marker['tags'] ?? [])))),
            'pin' => [
                'type' => 'preset_svg',
                'shape' => $shape,
                'fill' => isset($pin['fill']) ? (string) $pin['fill'] : '#2563eb',
                'stroke' => isset($pin['stroke']) ? (string) $pin['stroke'] : '#ffffff',
                'icon' => isset($pin['icon']) ? sanitize_key((string) $pin['icon']) : '',
                'label' => isset($pin['label']) ? sanitize_text_field((string) $pin['label']) : '',
            ],
            'popup' => [
                'title' => isset($popup['title']) ? sanitize_text_field((string) $popup['title']) : '',
                'body' => isset($popup['body']) ? wp_kses((string) $popup['body'], $this->popupKses()) : '',
                'image_url' => isset($popup['image_url']) ? esc_url_raw((string) $popup['image_url']) : '',
                'cta_label' => isset($popup['cta_label']) ? sanitize_text_field((string) $popup['cta_label']) : '',
                'cta_url' => isset($popup['cta_url']) ? esc_url_raw((string) $popup['cta_url']) : '',
            ],
        ];
    }

    private function popupKses(): array
    {
        return [
            'a' => ['href' => true, 'target' => true, 'rel' => true],
            'br' => [], 'em' => [], 'strong' => [], 'p' => [],
            'span' => [], 'ul' => [], 'ol' => [], 'li' => [],
        ];
    }
}
