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
import { createFilterPanel, el } from './filter-panel.js';
import { createListView } from './list-view.js';

registerDriver('osm_leaflet', createOsmLeafletDriver);

function init() {
	document.querySelectorAll('.gutensuite-map-shell').forEach((shell) => {
		shell.innerHTML = '<div class="gsm-loading" role="status">Loading map…</div>';
		hydrate(shell).catch((err) => {
			shell.innerHTML = '<div class="gsm-error">Map could not be loaded.</div>';
			if (window.console) {
				window.console.error('[gutensuite-map]', err);
			}
		});
	});
}

// Fallback base for whichever permalink shape the primary base lacks.
// With plain permalinks the rewrite path (/wp-json/) 404s, and with pretty
// permalinks the ?rest_route= form still works, so only the mismatched
// shape needs a recovery candidate.
function restBaseCandidates(shell) {
	const bases = [
		shell.dataset.restBase,
		window.gutensuiteMapFrontend && window.gutensuiteMapFrontend.restUrl,
	].filter(Boolean);

	const hasQueryShape = bases.some((base) => base.includes('?'));
	bases.push(
		hasQueryShape
			? window.location.origin + '/wp-json/gutensuite-map/v1/'
			: window.location.origin + '/index.php?rest_route=/gutensuite-map/v1/'
	);

	return [...new Set(bases)];
}

/** base may carry a query string (plain permalinks), so params join with "&". */
function joinParams(base, path, qs) {
	if (!qs) {
		return base + path;
	}
	return `${base}${path}${base.includes('?') ? '&' : '?'}${qs}`;
}

async function fetchRender(bases, mapId, qs) {
	let lastUrl = '';
	let lastStatus = 0;
	let lastBody = '';

	for (const base of bases) {
		const url = joinParams(base, `maps/${mapId}/render`, qs);
		let res;
		try {
			res = await fetch(url, { headers: { Accept: 'application/json' } });
		} catch (err) {
			lastUrl = url;
			continue;
		}

		const isJson = (res.headers.get('content-type') || '').includes('application/json');
		if (!res.ok || !isJson) {
			lastUrl = url;
			lastStatus = res.status;
			lastBody = (await res.text()).slice(0, 200);
			continue;
		}

		return res.json();
	}

	throw new Error(
		`Render request failed: ${lastStatus || 'network error'} ${lastUrl}` +
			(lastBody ? ` — ${lastBody}` : '')
	);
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

	const config = await fetchRender(restBaseCandidates(shell), mapId, params.toString());
	mountInstance(shell, config);
}

function mountInstance(shell, config) {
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
	// The shortcode's height arrives as an inline style and wins over the map setting.
	if (!shell.style.getPropertyValue('--gsm-height') && layout.height) {
		shell.style.setProperty('--gsm-height', layout.height);
	}

	shell.innerHTML = '';
	shell.classList.add(`gsm-mode-${mode}`, `gsm-panel-${layout.filter_panel || 'left'}`);

	let driver = null;
	let listView = null;
	let predicate = () => true;
	let distances = null;

	const inner = el('div', 'gsm-inner');
	const side = el('aside', 'gsm-side');
	const mapEl = mode !== 'list' ? el('div', 'gsm-canvas') : null;
	inner.appendChild(side);
	if (mapEl) inner.appendChild(mapEl);
	shell.appendChild(inner);

	const applyFilters = () => {
		const visible = visibleMarkers.filter(predicate);
		if (distances) visible.sort((a, b) => distances[a.id] - distances[b.id]);
		const ids = new Set(visible.map((m) => m.id));
		if (driver) driver.applyFilter((id) => ids.has(id));
		if (listView) listView.render(visible, distances);
	};

	if (shell.dataset.filters !== 'false') {
		createFilterPanel(side, {
			markers: visibleMarkers,
			terms,
			onChange: (pred) => {
				predicate = pred;
				applyFilters();
			},
			onLocate: (from) => {
				distances = {};
				visibleMarkers.forEach((m) => (distances[m.id] = kilometres(from, m)));
				applyFilters();
			},
		});
	}

	if (mode !== 'map') {
		const wrap = el('div', 'gsm-list-wrap');
		side.appendChild(wrap);
		listView = createListView(wrap, {
			terms,
			showLinks: mode === 'list',
			onCardClick: (id) => driver && driver.flyTo(id),
		});
	}

	if (mapEl) {
		const factory = getDriver(config.provider);
		if (!factory) throw new Error(`Unknown provider: ${config.provider}`);
		driver = factory();
		driver.mount(mapEl, { ...config, markers: visibleMarkers }, {
			onSelect: (id) => listView && listView.select(id),
		});
	}

	applyFilters();
}

/** Great-circle distance between two {lat, lng} points. */
function kilometres(a, b) {
	const rad = Math.PI / 180;
	const h =
		Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
		Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
	return 12742 * Math.asin(Math.sqrt(h));
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', init);
} else {
	init();
}
