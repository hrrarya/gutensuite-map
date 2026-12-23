/**
 * OpenStreetMap / Leaflet frontend driver.
 * Leaflet JS is webpack-bundled from npm; its stylesheet is served
 * from assets/lib/leaflet/leaflet.css (registered in AssetManager).
 */

import L from 'leaflet';
import { renderPinSvg } from '../pin-renderer.js';
import { directionsUrl } from '../list-view.js';

export function createOsmLeafletDriver() {
	let map = null;
	let markerLayers = null; // id -> L.marker
	let activePredicate = null;
	let container = null;
	let config = null;
	let boundsPadding = [32, 32];

	const api = {
		mount(el, cfg, ctx) {
			container = el;
			config = cfg;

			const vp = cfg.viewport || {};
			boundsPadding = vp.padding_px || [32, 32];

			map = L.map(el, {
				center: [vp.center ? vp.center.lat : 23.8103, vp.center ? vp.center.lng : 90.4125],
				zoom: vp.zoom || 13,
				minZoom: vp.min_zoom || 2,
				maxZoom: vp.max_zoom || 19,
				zoomControl: !!(cfg.controls && cfg.controls.zoom),
				attributionControl: true,
			});

			L.tileLayer(cfg.tiles.url, {
				attribution: cfg.tiles.attribution,
				maxZoom: cfg.tiles.max_zoom || 19,
			}).addTo(map);

			if (cfg.controls && cfg.controls.fullscreen) {
				addFullscreenButton(el);
			}

			new ResizeObserver(() => map && map.invalidateSize()).observe(el);

			api.ctx = ctx;
			markerLayers = {};
			api.renderMarkers(cfg.markers || []);

			if (vp.fit_bounds && (cfg.markers || []).length > 1) {
				const group = [];
				Object.values(markerLayers).forEach((m) => group.push(m.getLatLng()));
				map.fitBounds(L.latLngBounds(group), { padding: boundsPadding });
			}

			return api;
		},

		setViewport(vp) {
			if (!map || !vp || !vp.center) {
				return;
			}
			map.setView([vp.center.lat, vp.center.lng], vp.zoom || map.getZoom());
		},

		renderMarkers(markers) {
			if (!map) {
				return;
			}
			Object.values(markerLayers).forEach((m) => m.remove());
			markerLayers = {};

			(markers || []).forEach((marker) => {
				const layer = L.marker([marker.lat, marker.lng], {
					icon: pinIcon(marker.pin || {}),
					riseOnHover: true,
					title: marker.title || '',
				});

				layer.bindPopup(popupHtml(marker), { maxWidth: 300, className: 'gsm-popup' });
				layer.on('popupopen', () => api.ctx && api.ctx.onSelect && api.ctx.onSelect(marker.id));
				layer.addTo(map);
				markerLayers[marker.id] = layer;
			});

			applyCurrentFilter();
		},

		setClustering() {
			// Clustering ships in v1.1 (Leaflet.markercluster).
		},

		applyFilter(predicate) {
			activePredicate = predicate;
			applyCurrentFilter();
		},

		openPopup(markerId) {
			const layer = markerLayers ? markerLayers[markerId] : null;
			if (layer && map) {
				map.panTo(layer.getLatLng());
				layer.openPopup();
			}
		},

		flyTo(markerId) {
			const layer = markerLayers ? markerLayers[markerId] : null;
			if (layer && map) {
				map.flyTo(layer.getLatLng(), Math.max(map.getZoom(), 15));
				layer.openPopup();
			}
		},

		destroy() {
			if (map) {
				map.remove();
				map = null;
				markerLayers = null;
			}
		},

		getMap() {
			return map;
		},
	};

	function applyCurrentFilter() {
		if (!markerLayers || !map) {
			return;
		}
		Object.keys(markerLayers).forEach((id) => {
			const layer = markerLayers[id];
			const visible = activePredicate ? activePredicate(id) : true;
			if (visible && !map.hasLayer(layer)) {
				map.addLayer(layer);
			} else if (!visible && map.hasLayer(layer)) {
				map.removeLayer(layer);
			}
		});
	}

	function pinIcon(pin) {
		const html = renderPinSvg(pin);
		const w = pin.shape === 'pill' ? 26 : pin.shape === 'teardrop' ? 30 : 26;
		const h = pin.shape === 'teardrop' ? 40 : 26;
		const anchorY = pin.shape === 'teardrop' ? h : h / 2;
		return L.divIcon({
			className: 'gsm-pin-wrap',
			html,
			iconSize: [w, h],
			iconAnchor: [w / 2, anchorY],
			popupAnchor: [0, -anchorY + 6],
		});
	}

	function popupHtml(marker) {
		const popup = marker.popup || {};
		const parts = [];
		if (popup.image_url) {
			parts.push(`<img class="gsm-popup-img" src="${esc(popup.image_url)}" alt="" loading="lazy"/>`);
		}
		parts.push(`<h4 class="gsm-popup-title">${esc(popup.title || marker.title || '')}</h4>`);
		if (marker.address) {
			parts.push(`<p class="gsm-popup-address">${esc(marker.address)}</p>`);
		}
		if (popup.body) {
			parts.push(`<div class="gsm-popup-body">${popup.body}</div>`);
		}
		if (popup.cta_label && popup.cta_url) {
			parts.push(`<a class="gsm-popup-cta" href="${esc(popup.cta_url)}" target="_blank" rel="noopener noreferrer">${esc(popup.cta_label)}</a>`);
		}
		parts.push(`<a class="gsm-popup-cta" href="${directionsUrl(marker)}" target="_blank" rel="noopener noreferrer">Get directions</a>`);
		return parts.join('');
	}

	function addFullscreenButton(el) {
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'gsm-fullscreen-btn';
		btn.setAttribute('aria-label', 'Toggle fullscreen');
		btn.textContent = 'Full screen';
		btn.addEventListener('click', () => {
			const shell = el.closest('.gutensuite-map-shell');
			if (document.fullscreenElement === shell) {
				document.exitFullscreen();
			} else if (shell.requestFullscreen) {
				shell.requestFullscreen();
			}
		});
		el.appendChild(btn);
	}

	return api;
}

function esc(s) {
	return String(s).replace(/[&<>"']/g, (c) => ({
		'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
	}[c]));
}
