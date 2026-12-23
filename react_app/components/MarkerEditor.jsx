import { useEffect, useState } from "react";
import { Save, Trash2 } from "lucide-react";
import { api, numericId } from "../api.js";
import PinBuilder from "./PinBuilder.jsx";

const ICONS = [
	["", "None"],
	["store", "Store"],
	["home", "Home"],
	["coffee", "Coffee"],
	["parking", "Parking"],
	["star", "Star"],
	["info", "Info"],
	["restaurant", "Restaurant"],
	["walk", "Walk"],
	["pharmacy", "Pharmacy"],
	["pin", "Pin"],
];

const SHAPES = [
	["teardrop", "Teardrop"],
	["circle", "Circle"],
	["square", "Square"],
	["pill", "Pill"],
];

export default function MarkerEditor({ marker, terms, onSave, onDelete }) {
	const [form, setForm] = useState(marker);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	// Follow drags on the map without dropping other edits.
	useEffect(() => setForm((f) => ({ ...f, lat: marker.lat, lng: marker.lng })), [marker.lat, marker.lng]);
	const [tagText, setTagText] = useState((marker.tags || []).join(", "));
	const [saved, setSaved] = useState(false);

	const set = (path, value) => setForm((f) => ({ ...f, [path]: value }));
	const setPin = (key, value) => setForm((f) => ({ ...f, pin: { ...f.pin, [key]: value } }));
	const setPopup = (key, value) => setForm((f) => ({ ...f, popup: { ...f.popup, [key]: value } }));

	const save = async () => {
		setBusy(true);
		setSaved(false);
		setError("");
		try {
			const updated = await api.updateMarker(numericId(form.id), {
				title: form.title,
				address: form.address || "",
				lat: form.lat,
				lng: form.lng,
				category_ids: form.category_ids || [],
				tags: form.tags || [],
				pin: form.pin,
				popup: form.popup,
			});
			onSave(updated);
			setSaved(true);
		} catch (e) {
			setError(e.message);
		}
		setBusy(false);
	};

	const categories = terms.filter((t) => t.type === "category");

	const toggleCategory = (id) => {
		const ids = form.category_ids || [];
		const adding = !ids.includes(id);
		const pin = adding && terms.find((t) => t.id === id)?.default_pin;
		setForm((f) => ({
			...f,
			category_ids: adding ? [...ids, id] : ids.filter((x) => x !== id),
			pin: pin ? { ...f.pin, ...pin } : f.pin,
		}));
	};

	return (
		<div className="gsm-panel">
			<h2>{form.title || "Marker"}</h2>
			{error && <div className="gsm-notice is-error">{error}</div>}

			<div className="gsm-form-grid">
				<div className="gsm-field" style={{ gridColumn: "1 / -1" }}>
				<label>Title</label>
				<input type="text" value={form.title || ""} onChange={(e) => set("title", e.target.value)} />
			</div>
				<div className="gsm-field">
					<label>Address</label>
					<input type="text" value={form.address || ""} onChange={(e) => set("address", e.target.value)} />
				</div>
				<div className="gsm-field">
				<label>Lat</label>
				<input type="number" step="0.0001" value={form.lat} onChange={(e) => set("lat", Number(e.target.value))} />
				</div>
				<div className="gsm-field">
				<label>Lng</label>
				<input type="number" step="0.0001" value={form.lng} onChange={(e) => set("lng", Number(e.target.value))} />
				</div>
			</div>

			{categories.length > 0 && (
				<>
				<h3 style={{ margin: "16px 0 6px", fontSize: 13 }}>Categories</h3>
				{categories.map((t) => (
					<label key={t.id} className="gsm-check-row">
					<input
						type="checkbox"
						checked={(form.category_ids || []).includes(t.id)}
						onChange={() => toggleCategory(t.id)}
					/>
					{t.name}
				</label>
				))}
				</>
			)}

			<div className="gsm-field" style={{ marginTop: 12 }}>
			<label>Tags (comma-separated slugs)</label>
				<input
					type="text"
					value={tagText}
					onChange={(e) => {
						setTagText(e.target.value);
						set("tags", e.target.value.split(",").map((s) => s.trim()).filter(Boolean));
					}}
					placeholder="open_now, parking"
				/>
			</div>

			<PinBuilder pin={form.pin || {}} onChange={(p) => set("pin", p)} />

			<h3 style={{ margin: "16px 0 6px", fontSize: 13 }}>Popup Content</h3>
			<div className="gsm-form-grid">
				<div className="gsm-field" style={{ gridColumn: "1 / -1" }}>
					<label>Title</label>
					<input type="text" value={(form.popup && form.popup.title) || ""} onChange={(e) => setPopup("title", e.target.value)} />
				</div>
				<div className="gsm-field" style={{ gridColumn: "1 / -1" }}>
					<label>Body (basic HTML allowed)</label>
					<textarea value={(form.popup && form.popup.body) || ""} onChange={(e) => setPopup("body", e.target.value)} />
				</div>
				<div className="gsm-field" style={{ gridColumn: "1 / -1" }}>
					<label>Image URL</label>
					<input type="url" value={(form.popup && form.popup.image_url) || ""} onChange={(e) => setPopup("image_url", e.target.value)} placeholder="https://…" />
				</div>
				<div className="gsm-field">
					<label>CTA Label</label>
					<input type="text" value={(form.popup && form.popup.cta_label) || ""} onChange={(e) => setPopup("cta_label", e.target.value)} placeholder="View website" />
				</div>
				<div className="gsm-field">
					<label>CTA URL</label>
					<input type="url" value={(form.popup && form.popup.cta_url) || ""} onChange={(e) => setPopup("cta_url", e.target.value)} />
				</div>
			</div>

			<div className="gsm-inline" style={{ marginTop: 18 }}>
				<button type="button" className="gsm-btn is-primary" disabled={busy} onClick={save}>
					<Save size={16} aria-hidden="true" />Save marker
				</button>
				{saved && <span role="status">Saved</span>}
				<button type="button" className="gsm-btn is-destructive" onClick={() => onDelete(form.id)}>
					<Trash2 size={16} aria-hidden="true" />Delete marker
				</button>
			</div>
		</div>
	);
}
