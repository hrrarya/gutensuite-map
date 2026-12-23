import { useEffect, useRef } from "react";
import L from "leaflet";
import "../../assets/lib/leaflet/leaflet.css";
import { renderPinSvg } from "../../frontend_app/pin-renderer.js";

/**
 * Leaflet canvas embedded in the admin builder.
 * Click map = add marker; drag marker = move; click marker = select.
 */
export default function MarkerCanvas({ map, form, markers, selectedId, onAdd, onMove, onSelect }) {
	const elRef = useRef(null);
	const mapRef = useRef(null);
	const layersRef = useRef({});
	const cbRef = useRef({ onAdd, onMove, onSelect });
	cbRef.current = { onAdd, onMove, onSelect };

	const tileStyle = form.tileStyle || "osm_standard";

	// Init once per map.
	useEffect(() => {
		const instance = L.map(elRef.current, {
			center: [Number(form.centerLat) || 23.8103, Number(form.centerLng) || 90.4125],
			zoom: Number(form.zoom) || 13,
		});
		mapRef.current = instance;

		instance.on("click", (e) => cbRef.current.onAdd(e.latlng.lat, e.latlng.lng));

		return () => {
			instance.remove();
			mapRef.current = null;
			layersRef.current = {};
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [map.id]);

	// Sync tile layer with the chosen style.
	useEffect(() => {
		const instance = mapRef.current;
		if (!instance) return;

		const tiles = {
			osm_standard: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
			osm_hot: "https://tile.openstreetmap.fr/hot/{z}/{x}/{y}.png",
			carto_voyager: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
			carto_light: "https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png",
		};

		const layer = L.tileLayer(form.customTileUrl || tiles[tileStyle] || tiles.osm_standard, {
			attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
		});
		layer.addTo(instance);

		return () => instance.removeLayer(layer);
	}, [tileStyle, form.customTileUrl]);

	// Follow the starting view and zoom settings.
	useEffect(() => {
		const instance = mapRef.current;
		const lat = parseFloat(form.centerLat);
		const lng = parseFloat(form.centerLng);
		if (!instance || Number.isNaN(lat) || Number.isNaN(lng)) return;
		const min = Number(form.minZoom) || 2;
		const max = Number(form.maxZoom) || 19;
		instance.setMinZoom(min);
		instance.setMaxZoom(max);
		instance.setView([lat, lng], Math.min(max, Math.max(min, Number(form.zoom) || 13)));
	}, [form.centerLat, form.centerLng, form.zoom, form.minZoom, form.maxZoom]);

	useEffect(() => {
		const control = mapRef.current?.zoomControl;
		if (!control) return;
		if (form.zoomControl) control.addTo(mapRef.current);
		else control.remove();
	}, [form.zoomControl]);

	// Sync markers.
	useEffect(() => {
		const instance = mapRef.current;
		if (!instance) return;

		Object.values(layersRef.current).forEach((l) => l.remove());
		layersRef.current = {};

		markers.forEach((m) => {
			const pin = m.pin || {};
			const w = pin.shape === "pill" ? 26 : pin.shape === "teardrop" ? 30 : 26;
			const h = pin.shape === "teardrop" ? 40 : 26;

			const layer = L.marker([m.lat, m.lng], {
				icon: L.divIcon({
					className: "gsm-pin-wrap",
				html: renderPinSvg(pin) + (m.id === selectedId ? `<style>.x{}</style>` : ""),
					iconSize: [w, h],
					iconAnchor: [w / 2, pin.shape === "teardrop" ? h : h / 2],
				}),
				draggable: true,
				title: m.title || "",
			});

			layer.on("click", (e) => {
				L.DomEvent.stopPropagation(e);
				cbRef.current.onSelect(m.id);
			});
			layer.on("dragend", (e) => {
				const pos = e.target.getLatLng();
				cbRef.current.onMove(m.id, pos.lat, pos.lng);
			});

			layer.addTo(instance);
			layersRef.current[m.id] = layer;
		});
	}, [markers, selectedId]);

	return (
		<div>
			<div className="gsm-canvas-wrap">
				<div ref={elRef} style={{ height: "100%" }} />
				<div className="gsm-canvas-hint">Click map to add a marker · drag marker to move</div>
			</div>
		</div>
	);
}
