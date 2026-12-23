import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

export default function MapsList({ onEdit }) {
	const [maps, setMaps] = useState(null);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const [title, setTitle] = useState(null);
	const [copied, setCopied] = useState(0);

	const load = useCallback(() => {
		api
			.listMaps()
			.then((rows) => {
				setMaps(rows);
				setError("");
			})
			.catch((e) => setError(e.message));
	}, []);

	useEffect(load, [load]);

	const addMap = async (e) => {
		e.preventDefault();
		if (!title.trim()) return;
		setBusy(true);
		try {
			const map = await api.createMap(title.trim());
			onEdit(map.id);
		} catch (err) {
			setError(err.message);
			setBusy(false);
		}
	};

	const copy = (id) =>
		navigator.clipboard?.writeText(`[gutensuite-map id=${id}]`).then(() => setCopied(id));

	const removeMap = async (id, title) => {
		if (!window.confirm(`Delete "${title}" and all its markers? Data cannot be recovered.`)) return;
		setBusy(true);
		try {
			await api.deleteMap(id);
			load();
		} catch (e) {
			setError(e.message);
		}
		setBusy(false);
	};

	return (
		<div>
			{error && <div className="gsm-notice is-error">{error}</div>}
			<div className="gsm-head">
				<h2>Maps</h2>
				<button type="button" className="gsm-btn is-primary" onClick={() => setTitle("")}>Add new map</button>
			</div>

			{maps === null ? (
				<p className="gsm-empty">Loading maps…</p>
			) : maps.length === 0 ? (
				<p className="gsm-empty">No maps yet. Create your first map.</p>
			) : (
				<div className="gsm-cards">
					{maps.map((m) => (
						<div className="gsm-panel" key={m.id}>
							<div className="gsm-head">
								<h3>{m.title}</h3>
								<span className="gsm-chip">{m.status}</span>
							</div>
							<p>Updated {m.updated_at}</p>
							<div className="gsm-head">
								<code className="gsm-shortcode">[gutensuite-map id={m.id}]</code>
								<button type="button" className="gsm-btn" onClick={() => copy(m.id)}>{copied === m.id ? "Copied" : "Copy"}</button>
							</div>
							<div className="gsm-inline">
								<button type="button" className="gsm-btn is-primary" onClick={() => onEdit(m.id)}>Edit map</button>
								<button type="button" className="gsm-btn is-destructive" disabled={busy} onClick={() => removeMap(m.id, m.title)}>Delete</button>
							</div>
						</div>
					))}
				</div>
			)}

			{title !== null && (
				<div className="gsm-modal">
					<form className="gsm-panel" onSubmit={addMap} onKeyDown={(e) => e.key === "Escape" && setTitle(null)}>
						<h3>Create a map</h3>
						<div className="gsm-field">
							<label htmlFor="gsm-new-title">Map title</label>
							<input id="gsm-new-title" type="text" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
						</div>
						<div className="gsm-inline">
							<button type="submit" className="gsm-btn is-primary" disabled={busy || !title.trim()}>Create map</button>
							<button type="button" className="gsm-btn" onClick={() => setTitle(null)}>Cancel</button>
						</div>
					</form>
				</div>
			)}
		</div>
	);
}
