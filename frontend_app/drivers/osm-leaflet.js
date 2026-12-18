/**
 * OpenStreetMap / Leaflet frontend driver.
 */

import { renderPinSvg } from '../pin-renderer.js';

export function createOsmLeafletDriver() {
	let map = null;
	let tileLayer = null;
	let markerLayers = null; // id -> L.marker
	let allMarkers = [];
	let activePredicate = null;
	let container = null;
	let config = null;
	let openPopupHandler = null;
	let markerClickHandler = null;
	let boundsPadding = [32, 32];

	const api = {
		mount(el, cfg, ctx) {
			container = el;
			config = cfg;
			openPopupHandler = ctx.onOpenPopup || null;
			markerClickHandler = ctx.onMarkerClick || null;

			const vp = cfg.viewport || {};
			boundsPadding = vp.padding_px || [32, 32];

			map = window.L.map(el, {
				center: [vp.center ? vp.center.lat : 23.8103, vp.center ? vp.center.lng : 90.4125],
				zoom: vp.zoom || 13,
				minZoom: vp.min_zoom || 2,
				maxZoom: vp.max_zoom || 19,
				zoomControl: !!(cfg.controls && cfg.controls.zoom),
				attributionControl: true,
			});

			tileLayer = window.L.tileLayer(cfg.tiles.url, {
				attribution: cfg.tiles.attribution,
				maxZoom: cfg.tiles.max_zoom || 19,
			});
			tileLayer.addTo(map);

			if (cfg.controls && cfg.controls.fullscreen) {
				addFullscreenButton(el, map);
			}

			markerLayers = {};
			api.renderMarkers(cfg.markers || []);

			if (vp.fit_bounds && (cfg.markers || []).length > 1) {
				const group = [];
			Object.values(markerLayers).forEach((m) => group.push(m.getLatLng()));
				map.fitBounds(window.L.latLngBounds(group), { padding: boundsPadding });
			}

			return api;
		},

		setViewport(vp) {
			if (!map || !vp) {
				return;
			}
			if (vp.center) {
				map.setView([vp.center.lat, vp.center.lng], vp.zoom || map.getZoom());
			}
		},

		renderMarkers(markers) {
			allMarkers = markers || [];
			if (!map) {
				return;
			}

			Object.values(markerLayers).forEach((m) => m.remove());
			markerLayers = {};

			allMarkers.forEach((marker) => {
				const layer = window.L.marker([marker.lat, marker.lng], {
					icon: pinIcon(marker.pin || {}),
					riseOnHover: true,
					title: marker.title || '',
				});

				layer.bindPopup(popupHtml(marker), { maxWidth: 300, className: 'gsm-popup' });

				layer.on('click', () => {
					if (markerClickHandler) {
						markerClickHandler(marker.id);
					}
				});

				layer.addTo(map);
				markerLayers[marker.id] = layer;
			});

			applyCurrentFilter();
		},

		setClustering(enabled) {
			// Clustering ships in v1.1 (Leaflet.markercluster).
			if (enabled) {
				// no-op placeholder
			}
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
				tileLayer = null;
			}
		},

		getMap() {
			return map;
		},
	};

	function applyCurrentFilter() {
			if (!markerLayers) {
				return;
			}
			Object.keys(markerLayers).forEach((id) => {
				const layer = markerLayers[id];
				const visible = activePredicate ? activePredicate(id) : true;
				if (visible) {
					if (!map.hasLayer(layer)) {
						map.addLayer(layer);
					}
				} else if (map.hasLayer(layer)) {
					map.removeLayer(layer);
				}
			});
		}

	function pinIcon(pin) {
			const html = renderPinSvg(pin);
			const w = pin.shape === 'pill' ? 26 : pin.shape === 'teardrop' ? 30 : 26;
			const h = pin.shape === 'teardrop' ? 40 : 26;
			const anchorY = pin.shape === 'teardrop' ? h : h / 2;
			return window.L.divIcon({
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
				parts.push(`<img class="gsm-popup-img" src="${escAttr(popup.image_url)}" alt="" loading="lazy"/>`);
			}
			if (popup.title) {
				parts.push(`<h4 class="gsm-popup-title">${escHtml(popup.title)}</h4>`);
			}
			if (popup.body) {
				parts.push(`<div class="gsm-popup-body">${popup.body}</div>`);
			}
			if (popup.cta_label && popup.cta_url) {
				parts.push(`<a class="gsm-popup-cta" href="${escAttr(popup.cta_url)}" target="_blank" rel="noopener noreferrer">${escHtml(popup.cta_label)}</a>`);
			}
			return parts.join('');
		}

	function addFullscreenButton(el, mapInstance) {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'gsm-fullscreen-btn';
			btn.setAttribute('aria-label', 'Toggle fullscreen');
			btn.innerHTML = '&#x26F6;';
			btn.addEventListener('click', () => {
				if (document.fullscreenElement === el) {
					document.exitFullscreen();
				} else {
					el.requestFullscreen && el.requestFullscreen();
				}
			});
			el.appendChild(btn);
		}

	return api;
}

function escHtml(s) {
	return String(s).replace(/[&<>"']/g, (c) => ({
		'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
	}[c]));
}

function escAttr(s) {
	return escHtml(s);
}
