/**
 * Provider adapter contract + driver registry (frontend).
 *
 * Every provider driver implements:
 *   mount(containerEl, config, ctx)
 *   setViewport(viewport)
 *   renderMarkers(markers, pinRenderer)
 *   setClustering(enabled)
 *   applyFilter(predicate)
 *   openPopup(markerId)
 *   destroy()
 */

const drivers = {};

export function registerDriver(id, factory) {
	drivers[id] = factory;
}

export function getDriver(id) {
	return drivers[id] || drivers.osm_leaflet || null;
}

export function availableDrivers() {
	return Object.keys(drivers);
}

/**
 * Base class scaffolding the driver contract.
 */
export class ProviderAdapter {
	mount() { throw new Error('mount() not implemented'); }
	setViewport() { throw new Error('setViewport() not implemented'); }
	renderMarkers() { throw new Error('renderMarkers() not implemented'); }
	setClustering() { /* optional */ }
	applyFilter() { /* optional */ }
	openPopup() { /* optional */ }
	destroy() { throw new Error('destroy() not implemented'); }
}
