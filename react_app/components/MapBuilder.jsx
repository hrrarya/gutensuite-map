import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import MarkerCanvas from "./MarkerCanvas.jsx";
import MarkerEditor from "./MarkerEditor.jsx";

const TILE_STYLES = [
	["osm_standard", "OSM Standard"],
	["osm_hot", "Humanitarian OSM"],
	["carto_voyager", "CARTO Voyager"],
	["carto_light", "CARTO Light (no labels)"],
];

const MODES = [
	["split", "Map + List (split)"],
	["map", "Map only"],
	["list", "List only"],
];

export default function MapBuilder({ mapId, onBack }) {
	const [map, setMap] = useState(null);
	const [markers, setMarkers] = useState([]);
	const [terms, setTerms] = useState([]);
	const [tab, setTab] = useState("settings");
	const [selectedId, setSelectedId] = useState("");
	const [notice, setNotice] = useState("");
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);

	// Working copy of the map-level config for the settings form.
	const [form, setForm] = useState(null);

	const load = useCallback(() => {
		api
			.getMap(mapId)
			.then((m) => {
				setMap(m);
				setMarkers(m.markers || []);
				setForm(initForm(m));
				setError("");
			})
			.catch((e) => setError(e.message));
		api.listTerms().then(setTerms).catch(() => {});
	}, [mapId]);

	useEffect(load, [load]);

	const set = (path, value) =>
		setForm((f) => ({
			...f,
			[path]: value,
		}));

	const saveSettings = async () => {
		setBusy(true);
		try {
			const m = await api.updateMap(mapId, formToPayload(form, map));
			setMap(m);
			setNotice("Settings saved.");
			setError("");
			setTimeout(() => setNotice(""), 2500);
		} catch (e) {
			setError(e.message);
		}
		setBusy(false);
	};

	const addMarker = async (lat, lng) => {
		setBusy(true);
		try {
			const marker = await api.createMarker(mapId, {
				title: `Location ${markers.length + 1}`,
				lat,
				lng,
			});
			setMarkers((prev) => [...prev, marker]);
			setSelectedId(marker.id);
			setError("");
		} catch (e) {
			setError(e.message);
		}
		setBusy(false);
	};

	const moveMarker = async (markerId, lat, lng) => {
		setMarkers((prev) => prev.map((m) => (m.id === markerId ? { ...m, lat, lng } : m)));
		try {
			await api.updateMarker(String(markerId).replace(/^m_/, ""), { lat, lng });
		} catch (e) {
			setError(e.message);
		}
	};

	const updateMarker = (marker) =>
		setMarkers((prev) => prev.map((m) => (m.id === marker.id ? marker : m)));

	const removeMarker = async (markerId) => {
		if (!window.confirm("Delete this marker?")) return;
		setBusy(true);
		try {
			await api.deleteMarker(String(markerId).replace(/^m_/, ""));
			setMarkers((prev) => prev.filter((m) => m.id !== markerId));
			if (selectedId === markerId) setSelectedId("");
		} catch (e) {
			setError(e.message);
		}
		setBusy(false);
	};

	if (error && !map) {
		return (
			<div>
				<div className="gsm-notice is-error">{error}</div>
				<button type="button" className="gsm-btn" onClick={onBack}>
				&larr; Back to maps
				</button>
			</div>
		);
	}

	if (!map || !form) {
		return <p className="gsm-empty">Loading map…</p>;
	}

	const selected = markers.find((m) => m.id === selectedId) || null;

	return (
		<div>
			<div className="gsm-inline" style={{ marginBottom: 16 }}>
				<button type="button" className="gsm-btn is-ghost" onClick={onBack}>
					&larr; Back to maps
				</button>
				<h2 style={{ margin: 0 }}>
					{map.title}{" "}
				<code className="gsm-shortcode">[gutensuite-map id={map.id}]</code>
			</h2>
			</div>

			{error && <div className="gsm-notice is-error">{error}</div>}
			{notice && <div className="gsm-notice is-success">{notice}</div>}

			<div className="gsm-tabs">
				<button type="button" className={tab === "settings" ? "is-active" : ""} onClick={() => setTab("settings")}>
					Map Settings
				</button>
				<button type="button" className={tab === "markers" ? "is-active" : ""} onClick={() => setTab("markers")}>
					Markers ({markers.length})
				</button>
			</div>

			{tab === "settings" && (
				<div className="gsm-panel">
					<h2>Map Settings</h2>
				<div className="gsm-form-grid">
					<Text label="Title" value={form.title} onChange={(v) => set("title", v)} />
					<Select
						label="Provider"
						value={form.provider}
						onChange={(v) => set("provider", v)}
						options={(window.gutensuiteMapAdmin && window.gutensuiteMapAdmin.providers) || []}
					/>
					<Select
						label="Tile Style"
						value={form.tileStyle}
						onChange={(v) => set("tileStyle", v)}
						options={TILE_STYLES.map(([v, l]) => ({ value: v, label: l }))}
					/>
					<Text
						label="Custom Tile URL (optional, overrides style)"
						value={form.customTileUrl}
						onChange={(v) => set("customTileUrl", v)}
						placeholder="https://tiles.example.com/{z}/{x}/{y}.png"
					/>
					<Text label="Height" value={form.height} onChange={(v) => set("height", v)} placeholder="480px" />
					<Select
						label="Layout Mode"
						value={form.mode}
						onChange={(v) => set("mode", v)}
						options={MODES.map(([v, l]) => ({ value: v, label: l }))}
					/>
					<Select
						label="Filter Panel Side"
						value={form.filterPanel}
						onChange={(v) => set("filterPanel", v)}
						options={[
								{ value: "left", label: "Left" },
							{ value: "right", label: "Right" },
						]}
					/>
					<Num label="Center Lat" value={form.centerLat} onChange={(v) => set("centerLat", v)} step="0.0001" />
					<Num label="Center Lng" value={form.centerLng} onChange={(v) => set("centerLng", v)} step="0.0001" />
					<Num label="Zoom" value={form.zoom} onChange={(v) => set("zoom", v)} />
					<Num label="Min Zoom" value={form.minZoom} onChange={(v) => set("minZoom", v)} />
					<Num label="Max Zoom" value={form.maxZoom} onChange={(v) => set("maxZoom", v)} />
					<Text label="Accent Color" value={form.accent} onChange={(v) => set("accent", v)} type="text" />
					<Text label="Surface Color" value={form.surface} onChange={(v) => set("surface", v)} type="text" />
					<Text label="Corner Radius" value={form.radius} onChange={(v) => set("radius", v)} placeholder="10px" />
				</div>

				<div className="gsm-form-grid" style={{ marginTop: 14 }}>
					<Check label="Zoom controls" checked={form.controls.zoom} onChange={(v) => set("zoomControl", v)} />
					<Check label="Fullscreen button" checked={form.controls.fullscreen} onChange={(v) => set("fullscreen", v)} />
					<Check label="Search (v1.1)" checked={form.controls.search} onChange={(v) => set("search", v)} />
					<Check label="Clustering (v1.1)" checked={form.controls.clustering} onChange={(v) => set("clustering", v)} />
					<Check label="Fit bounds to markers" checked={form.fitBounds} onChange={(v) => set("fitBounds", v)} />
				</div>

				<div style={{ marginTop: 18 }}>
					<button type="button" className="gsm-btn is-primary" disabled={busy} onClick={saveSettings}>
						Save Settings
				</button>
				</div>
			</div>
			)}

			{tab === "markers" && (
				<div className="gsm-builder">
					<div className="gsm-builder-main">
					<MarkerCanvas
						map={map}
						form={form}
						markers={markers}
						selectedId={selectedId}
						onAdd={addMarker}
						onMove={moveMarker}
						onSelect={setSelectedId}
					/>

					<div className="gsm-panel" style={{ marginTop: 16 }}>
						<h2>Markers</h2>
						{markers.length === 0 && <p className="gsm-empty">Click the map to add your first marker.</p>}
						{markers.map((m) => (
							<div
								key={m.id}
								className={"gsm-marker-row" + (m.id === selectedId ? " is-selected" : "")}
								onClick={() => setSelectedId(m.id)}
							>
								<span dangerouslySetInnerHTML={{ __html: pinSvg(m.pin) }} />
								<span className="gsm-marker-row-title">{m.title}</span>
								<span className="gsm-chip">{m.lat.toFixed(4)}, {m.lng.toFixed(4)}</span>
								<button
									type="button"
									className="gsm-btn is-destructive is-ghost"
									onClick={(e) => {
										e.stopPropagation();
										removeMarker(m.id);
									}}
								>
									&times;
							</button>
							</div>
						))}
					</div>
				</div>

					<div className="gsm-builder-side">
					{selected ? (
						<MarkerEditor
							marker={selected}
							terms={terms}
							onSave={updateMarker}
							onDelete={removeMarker}
						/>
					) : (
						<div className="gsm-panel">
							<h2>Marker</h2>
							<p className="gsm-empty">
									Click the map to add a marker, or select one from the map or list to edit it.
							</p>
						</div>
					)}
				</div>
				</div>
			)}
		</div>
	);
}

function pinSvg(pin) {
	// Lazy require avoids pulling the renderer into module scope before bundling.
	return require("../../frontend_app/pin-renderer.js").renderPinSvg(pin || {});
}

function initForm(m) {
	const cfg = m.config || {};
	const pcfg = cfg.provider_config || {};
	const vp = cfg.viewport || {};
	const layout = cfg.layout || {};
	const controls = cfg.controls || {};
	const tokens = layout.theme_tokens || {};

	return {
		title: m.title,
		provider: m.provider || "osm_leaflet",
		tileStyle: pcfg.tile_style || "osm_standard",
		customTileUrl: pcfg.custom_tile_url || "",
		height: (layout.height || "480px").replace(/px$/, "") ,
		mode: layout.mode || "split",
		filterPanel: layout.filter_panel || "left",
		centerLat: (vp.center && vp.center.lat) || 23.8103,
		centerLng: (vp.center && vp.center.lng) || 90.4125,
		zoom: vp.zoom || 13,
		minZoom: vp.min_zoom || 2,
		maxZoom: vp.max_zoom || 19,
		accent: tokens["--gsm-accent"] || "#2563eb",
		surface: tokens["--gsm-surface"] || "#ffffff",
		radius: tokens["--gsm-radius"] || "10px",
		zoomControl: controls.zoom !== false,
		fullscreen: !!controls.fullscreen,
		search: !!controls.search,
		clustering: !!controls.clustering,
		fitBounds: !!vp.fit_bounds,
		controls: {
			zoom: controls.zoom !== false,
			fullscreen: !!controls.fullscreen,
			search: !!controls.search,
			clustering: !!controls.clustering,
		},
	};
}

function formToPayload(form, map) {
	return {
		title: form.title,
		provider: form.provider,
		provider_config: {
			tile_style: form.tileStyle,
			custom_tile_url: form.customTileUrl,
		},
		viewport: {
			center: { lat: Number(form.centerLat), lng: Number(form.centerLng) },
			zoom: Number(form.zoom),
			min_zoom: Number(form.minZoom),
		max_zoom: Number(form.maxZoom),
			fit_bounds: !!form.fitBounds,
		},
		layout: {
			height: String(form.height).endsWith("px") ? form.height : `${form.height}px`,
			mode: form.mode,
			filter_panel: form.filterPanel,
			theme_tokens: {
				"--gsm-accent": form.accent,
				"--gsm-surface": form.surface,
				"--gsm-radius": form.radius,
			},
		},
		controls: {
			zoom: !!form.zoomControl,
			fullscreen: !!form.fullscreen,
			search: !!form.search,
			clustering: !!form.clustering,
		},
	};
}

function Text({ label, value, onChange, type = "text", placeholder }) {
	return (
		<div className="gsm-field">
			<label>{label}</label>
			<input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
		</div>
	);
}

function Num({ label, value, onChange, step = "1" }) {
	return (
		<div className="gsm-field">
			<label>{label}</label>
			<input type="number" step={step} value={value} onChange={(e) => onChange(e.target.value)} />
		</div>
	);
}

function Select({ label, value, onChange, options }) {
	return (
		<div className="gsm-field">
			<label>{label}</label>
			<select value={value} onChange={(e) => onChange(e.target.value)}>
				{options.map((o) => (
					<option key={o.value || o.id} value={o.value || o.id}>
						{o.label}
				</option>
			))}
			</select>
		</div>
	);
}

function Check({ label, checked, onChange }) {
	return (
			<label className="gsm-check-row">
			<input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
			{label}
		</label>
	);
}
