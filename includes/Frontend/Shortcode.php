<?php

namespace GutenSuiteMap\Frontend;

/**
 * Registers the [gutensuite-map] shortcode. Placeholder shell —
 * full implementation lands in Phase 4.
 */
class Shortcode
{
    const TAG = 'gutensuite-map';

    public function __construct()
    {
        add_shortcode(self::TAG, [$this, 'render']);
    }

    public function render($atts = [])
    {
        $atts = shortcode_atts(
            [
                'id' => 0,
                'mode' => '',
                'height' => '',
                'provider' => '',
                'categories' => '',
                'filters' => '',
            ],
            $atts,
            self::TAG
        );

        if ((int) $atts['id'] < 1) {
            return '';
        }

        // Full hydration shell + provider transform lands with the frontend engine.
        return '<div class="gutensuite-map-shell" data-gutensuite-map-id="' . esc_attr($atts['id']) . '"></div>';
    }
}
