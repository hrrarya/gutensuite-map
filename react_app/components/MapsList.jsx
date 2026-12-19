import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

export default function MapsList({ onEdit }) {
	const [maps, setMaps] = useState(null);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);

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

	const addMap = async () => {
		const title = window.prompt("Map title:");
		if (!title) return;
		setBusy(true);
		try {
			const map = await api.createMap(title);
			onEdit(map.id);
		} catch (e) {
			setError(e.message);
		}
		setBusy(false);
	};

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

			<div className="gsm-panel">
			<div className="gsm-inline" style={{ justifyContent: "space-between", marginBottom: 12 }}>
				<h2 style={{ margin: 0 }}>All Maps</h2>
				<button type="button" className="gsm-btn is-primary" disabled={busy} onClick={addMap}>
					Add New Map
				</button>
			</div>

			{maps === null ? (
				<p className="gsm-empty">Loading maps…</p>
			) : maps.length === 0 ? (
				<p className="gsm-empty">No maps yet. Create your first map.</p>
			) : (
				<table className="gsm-table">
					<thead>
						<tr>
							<th>Title</th>
							<th>Shortcode</th>
							<th>Provider</th>
							<th>Updated</th>
							<th style={{ width: 170 }}>Actions</th>
						</tr>
					</thead>
					<tbody>
						{maps.map((m) => (
							<tr key={m.id}>
								<td>
									<strong>{m.title}</strong> <span className="gsm-chip">{m.status}</span>
								</td>
								<td>
									<code className="gsm-shortcode">[gutensuite-map id={m.id}]</code>
								</td>
								<td>{m.provider}</td>
								<td>{m.updated_at}</td>
								<td>
									<div className="gsm-inline">
										<button type="button" className="gsm-btn" onClick={() => onEdit(m.id)}>
												Edit
										</button>
										<button
											type="button"
											className="gsm-btn is-destructive"
											disabled={busy}
											onClick={() => removeMap(m.id, m.title)}
										>
											Delete
										</button>
									</div>
								</td>
							</tr>
						))}
						</tbody>
				</table>
				)}
			</div>
		</div>
	);
}
