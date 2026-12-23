<?php

namespace GutenSuiteMap\Frontend;

/**
 * [gutensuite-map] shortcode: semantic hydration shell.
 *
 * Renders a lightweight container carrying only the shortcode
 * attributes; the frontend engine fetches the provider-transformed
 * config from the REST render endpoint.
 */
class Shortcode
{
    const TAG = 'gutensuite-map';

    public function __construct()
    {
        add_shortcode(self::TAG, [$this, 'render']);
    }

    /**
     * @param array|string $atts
     * @return string
     */
    public function render($atts = [])
    {
        $atts = shortcode_atts(
            [
                'id' => 0,
                'mode' => '',       // map | list | split
                'height' => '',
                'provider' => '',
                'categories' => '',
                'filters' => '',
            ],
            $atts,
            self::TAG
        );

        $id = (int) $atts['id'];
        if ($id < 1) {
            return '';
        }

        AssetManager::enqueue_map_assets();

        $data = [
            'data-gutensuite-map-id' => $id,
            // Server-anchored REST base (handles plain permalinks:
            // index.php?rest_route=...). The JS fetch resolver prefers this
            // over the localized object or any hardcoded fallback.
            'data-rest-base' => esc_url_raw(rest_url(GUTENSUITE_MAP_REST_NAMESPACE . '/')),
        ];

        if ($atts['mode'] !== '') {
            $data['data-mode'] = sanitize_key($atts['mode']);
        }
        if ($atts['provider'] !== '') {
            $data['data-provider'] = sanitize_key($atts['provider']);
        }
        if ($atts['categories'] !== '') {
            $data['data-categories'] = sanitize_text_field($atts['categories']);
        }
        if ($atts['filters'] !== '') {
            $data['data-filters'] = rest_sanitize_boolean($atts['filters']) ? 'true' : 'false';
        }

        $style = '';
        if ($atts['height'] !== '') {
            $height = sanitize_text_field($atts['height']);
            // Accept px/vh values only; reject anything sketchy.
            if (preg_match('/^[0-9]+(px|vh|vw|%|em|rem)$/', $height)) {
                $style = sprintf(' style="--gsm-height:%s"', esc_attr($height));
            }
        }

        $attrs = '';
        foreach ($data as $key => $value) {
            $attrs .= sprintf(' %s="%s"', esc_attr($key), esc_attr($value));
        }

        return sprintf(
            '<div class="gutensuite-map-shell" role="region" aria-label="GutenSuite Map %d"%s%s></div>',
            $id,
            $attrs,
            $style
        );
    }
}
