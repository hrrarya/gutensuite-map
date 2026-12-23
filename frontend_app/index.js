/**
 * Frontend bootstrap: hydrates every [gutensuite-map] shell.
 *
 * 1. Finds .gutensuite-map-shell elements
 * 2. Fetches /wp-json/gutensuite-map/v1/maps/{id}/render
 * 3. Builds layout (map | list | split) with filter panel + list
 * 4. Mounts the provider driver
 */

import { registerDriver, getDriver } from './adapter.js';
import { createOsmLeafletDriver } from './drivers/osm-leaflet.js';
import { createFilterPanel } from './filter-panel.js';
import { createListView } from './list-view.js';

registerDriver('osm_leaflet', createOsmLeafletDriver);

const REST_BASE =
	window.gutensuiteMapFrontend && window.gutensuiteMapFrontend.restUrl
		? window.gutensuiteMapFrontend.restUrl
		: '/wp-json/gutensuite-map/v1/';

function init() {
	document.querySelectorAll('.gutensuite-map-shell').forEach((shell) => {
		hydrate(shell).catch((err) => {
			shell.innerHTML = '<div class="gsm-error">Map could not be loaded.</div>';
			if (window.console) {
				window.console.error('[gutensuite-map]', err);
			}
		});
	});
}

async function hydrate(shell) {
	const mapId = parseInt(shell.dataset.gutensuiteMapId, 10);
	if (!mapId) {
		return;
	}

	const params = new URLSearchParams();
	['provider', 'mode'].forEach((key) => {
		if (shell.dataset[key]) {
			params.set(key, shell.dataset[key]);
		}
	});

	// REST_BASE may itself carry a query string (plain permalinks:
	// index.php?rest_route=...), so params must be joined with "&", not "?".
	const qs = params.toString();
	const url = `${REST_BASE}maps/${mapId}/render`;
	
	const res = await fetch(qs ? `${url}${REST_BASE.includes('?') ? '&' : '?'}${qs}` : url, {
		headers: { Accept: 'application/json' },
	});
	if (!res.ok) {
		throw new Error(`Render request failed: ${res.status}`);
	}

	mountInstance(shell, await res.json());
}

function mountInstance(shell, config) {
	console.log(config);
	
	const layout = config.layout || {};
	const mode = layout.mode || 'split';
	const markers = config.markers || [];
	const terms = config.terms || [];

	// Category slug pre-filter from the shortcode.
	let visibleMarkers = markers;
	if (shell.dataset.categories) {
		const allowed = String(shell.dataset.categories)
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean);
		const slugById = {};
		terms.forEach((t) => {
			if (t.type === 'category') {
				slugById[t.id] = t.slug;
			}
		});
		visibleMarkers = markers.filter((m) =>
			(m.category_ids || []).some((id) => allowed.includes(slugById[id]))
		);
	}

	// Theme tokens as CSS custom properties.
	const tokens = layout.theme_tokens || {};
	Object.entries(tokens).forEach(([k, v]) => shell.style.setProperty(k, v));
	if (shell.dataset.height) {
		shell.style.setProperty('--gsm-height', shell.dataset.height);
	}

	shell.classList.add(`gsm-mode-${mode}`, `gsm-panel-${layout.filter_panel || 'left'}`);

	let driver = null;
	let listView = null;
	let predicate = () => true;

	const filtersEnabled = shell.dataset.filters !== 'false';
	const needsMap = mode !== 'list';
	const needsList = mode !== 'map';
	const hasTerms = terms.length > 0;

	const inner = document.createElement('div');
	inner.className = 'gsm-inner';

	let mapEl = null;
	if (needsMap) {
		mapEl = document.createElement('div');
		mapEl.className = 'gsm-canvas';
		inner.appendChild(mapEl);
	}

	let sideEl = null;
	if (needsList || (filtersEnabled && hasTerms)) {
		sideEl = document.createElement('aside');
		sideEl.className = 'gsm-side';
		inner.appendChild(sideEl);
	}

	shell.appendChild(inner);

	const applyFilters = () => {
		const visible = visibleMarkers.filter(predicate);
		if (driver) {
			driver.applyFilter((id) => {
				const m = visibleMarkers.find((mk) => mk.id === id);
				return m ? predicate(m) : false;
			});
		}
		if (listView) {
			listView.render(visible);
		}
	};

	if (needsMap) {
		const factory = getDriver(config.provider);
		if (!factory) {
			throw new Error(`Unknown provider: ${config.provider}`);
		}
		driver = factory();
		driver.mount(mapEl, config, {});
	}

	if (filtersEnabled && hasTerms && sideEl) {
		createFilterPanel(sideEl, {
			markers: visibleMarkers,
			terms,
			onChange: (pred) => {
				predicate = pred;
				applyFilters();
			},
		});
	}

	if (needsList && sideEl) {
		const listContainer = document.createElement('div');
		listContainer.className = 'gsm-list-wrap';
		sideEl.appendChild(listContainer);
		listView = createListView(listContainer, {
			markers: visibleMarkers,
			terms,
			onCardClick: (id) => {
				if (driver && driver.flyTo) {
					driver.flyTo(id);
				}
			},
		});
	}

	applyFilters();
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', init);
} else {
	init();
}
