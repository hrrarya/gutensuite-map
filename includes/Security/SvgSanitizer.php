<?php

namespace GutenSuiteMap\Security;

/**
 * Sanitizes custom SVG pin uploads: strips scripts, inline event
 * handlers, external xlink:href references and requires a valid
 * viewBox so the pin renders at a predictable size.
 */
class SvgSanitizer
{
    /**
     * Tags that survive sanitization.
     */
    const ALLOWED_TAGS = [
        'svg', 'g', 'defs', 'symbol', 'use', 'title', 'desc',
        'path', 'circle', 'ellipse', 'rect', 'line', 'polyline',
        'polygon', 'text', 'tspan', 'linearGradient', 'radialGradient',
        'stop', 'clipPath', 'mask', 'pattern', 'marker', 'filter',
        'feGaussianBlur', 'feOffset', 'feBlend', 'feColorMatrix',
        'feFlood', 'feComposite', 'feMerge', 'feMergeNode',
    ];

    /**
     * Attributes allowed globally (incl. presentation attributes).
     */
    const ALLOWED_ATTRS = [
        'id', 'class', 'viewBox', 'xmlns', 'xmlns:xlink',
        'd', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
        'width', 'height', 'fill', 'fill-opacity', 'fill-rule',
        'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap',
        'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset',
        'points', 'transform', 'gradientUnits', 'offset', 'stop-color',
        'stop-opacity', 'clip-path', 'mask', 'filter', 'font-size',
        'font-family', 'font-weight', 'text-anchor', 'dominant-baseline',
        'clipPathUnits', 'patternUnits', 'markerWidth', 'markerHeight',
        'orient', 'refX', 'refY', 'in', 'in2', 'result', 'values', 'type',
        'mode', 'stdDeviation', 'dx', 'dy', 'flood-color', 'flood-opacity',
        'preserveAspectRatio',
    ];

    /**
     * Clean an SVG document. Returns sanitized markup, or empty string
     * when the input is irrecoverably invalid.
     *
     * @return string
     */
    public function sanitize(string $svg): string
    {
        $svg = trim($svg);
        if ($svg === '' || stripos($svg, '<svg') === false) {
            return '';
        }

        $doc = new \DOMDocument();
        $prior = libxml_use_internal_errors(true);
        $loaded = $doc->loadXML($svg);
        libxml_clear_errors();
        libxml_use_internal_errors($prior);

        if (!$loaded) {
            return '';
        }

        // Reject DOCTYPE / external entities outright.
        if ($doc->doctype !== null) {
            return '';
        }

        $root = $doc->documentElement;
        if (!$root || strtolower($root->nodeName) !== 'svg') {
            return '';
        }

        $this->walk($root);

        // viewBox is mandatory for predictable scaling.
        if (!$root->getAttribute('viewBox')) {
            return '';
        }

        return $doc->saveXML($root);
    }

    /**
     * Is this SVG safe after sanitization?
     */
    public function is_valid(string $svg): bool
    {
        return $this->sanitize($svg) !== '';
    }

    private function walk(\DOMElement $el)
    {
        $children = [];
        foreach ($el->childNodes as $child) {
            $children[] = $child;
        }

        foreach ($children as $child) {
            if ($child instanceof \DOMElement) {
                if (!in_array($child->nodeName, self::ALLOWED_TAGS, true)
                    || $child->namespaceURI === null && strtolower($child->nodeName) === 'script') {
                    $el->removeChild($child);
                    continue;
                }
                $this->walk($child);
            } elseif ($child->nodeType === XML_PROCESSING_INSTRUCTION_NODE
                || $child->nodeType === XML_COMMENT_NODE) {
                $el->removeChild($child);
            }
        }

        foreach ($children as $child) {
            if ($child instanceof \DOMElement && $child->parentNode !== null) {
                // handled above
            }
        }

        foreach (iterator_to_array($el->attributes) as $attr) {
            $name = $attr->name;
            $value = $attr->value;

            // Strip every on* event handler.
            if (stripos($name, 'on') === 0) {
                $el->removeAttribute($name);
                continue;
            }

            // No external href / xlink:href targets.
            if (in_array($name, ['href', 'xlink:href'], true)) {
                if (!preg_match('/^#[a-zA-Z0-9_\-]+$/', $value)) {
                    $el->removeAttribute($name);
                }
                continue;
            }

            if (!in_array($name, self::ALLOWED_ATTRS, true)
                || stripos($value, 'javascript:') !== false) {
                $el->removeAttribute($name);
            }
        }
    }
}
