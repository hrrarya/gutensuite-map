import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Pencil, Plus, Trash2, X } from "lucide-react";
import Dialog, { useConfirm } from "./Dialog.jsx";
import { api } from "../api.js";

export default function MapsList({ onEdit }) {
	const [maps, setMaps] = useState(null);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const [title, setTitle] = useState(null);
	const [copied, setCopied] = useState(0);
	const [confirm, confirmDialog] = useConfirm();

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
		const yes = await confirm({
			title: "Delete map?",
			message: `"${title}" and all its markers will be deleted. This cannot be undone.`,
			action: "Delete map",
		});
		if (!yes) return;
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
				<button type="button" className="gsm-btn is-primary" onClick={() => { setError(""); setTitle(""); }}><Plus size={16} aria-hidden="true" />Add new map</button>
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
								<button type="button" className="gsm-btn" onClick={() => copy(m.id)}>{copied === m.id ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}{copied === m.id ? "Copied" : "Copy"}</button>
							</div>
							<div className="gsm-inline">
								<button type="button" className="gsm-btn is-primary" onClick={() => onEdit(m.id)}><Pencil size={16} aria-hidden="true" />Edit map</button>
								<button type="button" className="gsm-btn is-destructive" disabled={busy} onClick={() => removeMap(m.id, m.title)}><Trash2 size={16} aria-hidden="true" />Delete</button>
							</div>
						</div>
					))}
				</div>
			)}

			<Dialog isOpen={title !== null} title="Create a map" onClose={() => setTitle(null)}>
				<form onSubmit={addMap}>
					{error && <div className="gsm-notice is-error">{error}</div>}
					<div className="gsm-field">
						<label htmlFor="gsm-new-title">Map title</label>
						<input id="gsm-new-title" type="text" autoFocus value={title || ""} onChange={(e) => setTitle(e.target.value)} />
					</div>
					<div className="gsm-inline gsm-dialog-actions">
						<button type="button" className="gsm-btn" onClick={() => setTitle(null)}><X size={16} aria-hidden="true" />Cancel</button>
						<button type="submit" className="gsm-btn is-primary" disabled={busy || !(title || "").trim()}><Plus size={16} aria-hidden="true" />Create map</button>
					</div>
				</form>
			</Dialog>
			{confirmDialog}
		</div>
	);
}
