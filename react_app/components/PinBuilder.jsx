import { renderPinSvg } from "../../frontend_app/pin-renderer.js";

const SHAPES = [
	["teardrop", "Teardrop"],
	["circle", "Circle"],
	["square", "Square"],
	["pill", "Pill"],
];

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

export default function PinBuilder({ pin, onChange }) {
	const set = (key, value) => onChange({ ...pin, [key]: value });

	return (
		<div>
			<h3 style={{ margin: "16px 0 6px", fontSize: 13 }}>Pin</h3>
			<div className="gsm-pin-preview" style={{ marginBottom: 12 }}>
				<div dangerouslySetInnerHTML={{ __html: renderPinSvg(pin) }} />
			</div>

			<div className="gsm-form-grid">
				<div className="gsm-field">
					<label>Shape</label>
					<select value={pin.shape || "teardrop"} onChange={(e) => set("shape", e.target.value)}>
						{SHAPES.map(([v, l]) => (
							<option key={v} value={v}>
								{l}
						</option>
						))}
					</select>
			</div>
			<div className="gsm-field">
					<label>Icon</label>
					<select value={pin.icon || ""} onChange={(e) => set("icon", e.target.value)}>
						{ICONS.map(([v, l]) => (
								<option key={v} value={v}>
								{l}
						</option>
						))}
					</select>
			</div>
			<div className="gsm-field">
					<label>Fill</label>
				<div className="gsm-color-row">
					<input type="color" value={/^#[0-9a-f]{6}$/i.test(pin.fill || "") ? pin.fill : "#2563eb"} onChange={(e) => set("fill", e.target.value)} />
					<input type="text" value={pin.fill || ""} onChange={(e) => set("fill", e.target.value)} placeholder="#2563eb" />
				</div>
			</div>
			<div className="gsm-field">
					<label>Stroke</label>
					<div className="gsm-color-row">
					<input type="color" value={/^#[0-9a-f]{6}$/i.test(pin.stroke || "") ? pin.stroke : "#ffffff"} onChange={(e) => set("stroke", e.target.value)} />
					<input type="text" value={pin.stroke || ""} onChange={(e) => set("stroke", e.target.value)} placeholder="#ffffff" />
				</div>
			</div>
			<div className="gsm-field">
					<label>Label (max 3 chars)</label>
				<input type="text" value={pin.label || ""} maxLength={3} onChange={(e) => set("label", e.target.value)} />
			</div>
		</div>
		</div>
	);
}
