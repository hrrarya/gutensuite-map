<?php

namespace GutenSuiteMap\Providers;

/**
 * OpenStreetMap / Leaflet provider driver (v1.0 default).
 */
class OsmLeafletProvider implements ProviderInterface
{
    const TILE_STYLES = [
        'osm_standard' => [
            'label' => 'OSM Standard',
            'url' => 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            'attribution' => '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            'max_zoom' => 19,
        ],
        'osm_hot' => [
            'label' => 'Humanitarian OSM',
            'url' => 'https://tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
            'attribution' => '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Tiles style by <a href="https://www.hotosm.org/" target="_blank">HOT</a>',
            'max_zoom' => 19,
        ],
        'carto_voyager' => [
            'label' => 'CARTO Voyager',
            'url' => 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
            'attribution' => '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            'max_zoom' => 20,
        ],
        'carto_light' => [
            'label' => 'CARTO Light (no labels)',
            'url' => 'https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png',
            'attribution' => '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            'max_zoom' => 20,
        ],
    ];

    public function getId(): string
    {
        return 'osm_leaflet';
    }

    public function getLabel(): string
    {
        return 'OpenStreetMap (Leaflet)';
    }

    public function getDefaultConfig(): array
    {
        return [
            'tile_style' => 'osm_standard',
            'custom_tile_url' => '',
            'attribution' => self::TILE_STYLES['osm_standard']['attribution'],
        ];
    }

    public function transform(array $canonicalSchema): array
    {
        $config = array_merge($this->getDefaultConfig(), (array) ($canonicalSchema['provider_config'] ?? []));

        $tileUrl = $config['custom_tile_url'] !== ''
            ? $config['custom_tile_url']
            : (self::TILE_STYLES[$config['tile_style']] ?? self::TILE_STYLES['osm_standard'])['url'];

        $tileStyle = $config['custom_tile_url'] === '' && isset(self::TILE_STYLES[$config['tile_style']])
            ? $config['tile_style']
            : 'osm_standard';

        $viewport = (array) ($canonicalSchema['viewport'] ?? []);

        return [
            'provider' => $this->getId(),
            'map_id' => $canonicalSchema['map_id'] ?? 0,
            'tiles' => [
                'url' => $tileUrl,
                'attribution' => $config['attribution'],
                'max_zoom' => (self::TILE_STYLES[$tileStyle] ?? self::TILE_STYLES['osm_standard'])['max_zoom'],
            ],
            'viewport' => $viewport,
            'layout' => $canonicalSchema['layout'] ?? [],
            'controls' => $canonicalSchema['controls'] ?? [],
            'markers' => array_values($canonicalSchema['markers'] ?? []),
        ];
    }

    public function getAssetHandles(): array
    {
        // Bundled assets registered by Frontend\AssetManager.
        return ['gutensuite-map-leaflet', 'gutensuite-map-frontend'];
    }
}
