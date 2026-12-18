<?php

namespace GutenSuiteMap\Providers;

/**
 * Contract every map provider driver must implement.
 *
 * A provider takes Canonical Schema data and transforms it into
 * the exact structure its frontend map engine expects.
 */
interface ProviderInterface
{
    /**
     * Unique provider identifier, e.g. "osm_leaflet".
     *
     * @return string
     */
    public function getId(): string;

    /**
     * Human-readable label for admin UI, e.g. "OpenStreetMap (Leaflet)".
     *
     * @return string
     */
    public function getLabel(): string;

    /**
     * Default provider-specific configuration merged into the
     * canonical schema's provider_config block.
     *
     * @return array
     */
    public function getDefaultConfig(): array;

    /**
     * Transform canonical schema into provider-ready config for
     * the frontend driver. Must preserve all markers, styles and
     * attribution without data loss.
     *
     * @param array $canonicalSchema
     * @return array
     */
    public function transform(array $canonicalSchema): array;

    /**
     * Asset handles (styles/scripts) this provider requires on the
     * frontend, so the AssetManager can enqueue them conditionally.
     *
     * @return array
     */
    public function getAssetHandles(): array;
}
