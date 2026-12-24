<?php

namespace GutenSuiteMap\Providers;

/**
 * OpenStreetMap / Leaflet provider driver (v1.0 default).
 */
class OsmLeafletProvider implements ProviderInterface {

	const TILE_STYLES = array(
		'osm_standard'  => array(
			'label'       => 'OSM Standard',
			'url'         => 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
			'attribution' => '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
			'max_zoom'    => 19,
		),
		'osm_hot'       => array(
			'label'       => 'Humanitarian OSM',
			'url'         => 'https://tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
			'attribution' => '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Tiles style by <a href="https://www.hotosm.org/" target="_blank">HOT</a>',
			'max_zoom'    => 19,
		),
		'carto_voyager' => array(
			'label'       => 'CARTO Voyager',
			'url'         => 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
			'attribution' => '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
			'max_zoom'    => 20,
		),
		'carto_light'   => array(
			'label'       => 'CARTO Light (no labels)',
			'url'         => 'https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png',
			'attribution' => '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
			'max_zoom'    => 20,
		),
	);

	public function getId(): string {
		return 'osm_leaflet';
	}

	public function getLabel(): string {
		return 'OpenStreetMap (Leaflet)';
	}

	public function getDefaultConfig(): array {
		return array(
			'tile_style'      => 'osm_standard',
			'custom_tile_url' => '',
			'attribution'     => self::TILE_STYLES['osm_standard']['attribution'],
		);
	}

	public function transform( array $canonicalSchema ): array {
		$config = array_merge( $this->getDefaultConfig(), (array) ( $canonicalSchema['provider_config'] ?? array() ) );

		$tileStyle = $config['custom_tile_url'] === '' && isset( self::TILE_STYLES[ $config['tile_style'] ] )
			? $config['tile_style']
			: 'osm_standard';

		$tileUrl = $config['custom_tile_url'] !== ''
			? $config['custom_tile_url']
			: self::TILE_STYLES[ $tileStyle ]['url'];

		return array(
			'provider' => $this->getId(),
			'map_id'   => $canonicalSchema['map_id'] ?? 0,
			'tiles'    => array(
				'url'         => $tileUrl,
				'attribution' => $config['attribution'],
				'max_zoom'    => self::TILE_STYLES[ $tileStyle ]['max_zoom'],
			),
			'viewport' => $canonicalSchema['viewport'] ?? array(),
			'layout'   => $canonicalSchema['layout'] ?? array(),
			'controls' => $canonicalSchema['controls'] ?? array(),
			'markers'  => array_values( $canonicalSchema['markers'] ?? array() ),
		);
	}

	public function getAssetHandles(): array {
		// Leaflet is bundled inside the frontend chunk.
		return array( \GutenSuiteMap\Frontend\AssetManager::FRONTEND_HANDLE );
	}
}
