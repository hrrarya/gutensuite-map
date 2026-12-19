import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

export default function CategoryManager() {
	const [terms, setTerms] = useState(null);
	const [name, setName] = useState("");
	const [type, setType] = useState("category");
	const [error, setError] = useState("");

	const load = useCallback(() => {
		api.listTerms().then(setTerms).catch((e) => setError(e.message));
	}, []);

	useEffect(load, [load]);

	const add = async (e) => {
		e.preventDefault();
		if (!name.trim()) return;
		try {
			await api.createTerm({ name: name.trim(), type });
			setName("");
			setError("");
			load();
		} catch (err) {
			setError(err.message);
		}
	};

	const remove = async (id, termName) => {
		if (!window.confirm(`Delete "${termName}"? Markers keep their data; only the link is removed.`)) return;
		try {
			await api.deleteTerm(id);
			load();
		} catch (err) {
			setError(err.message);
		}
	};

	const groups = [
		{ key: "category", label: "Categories" },
		{ key: "tag", label: "Tags" },
	];

	return (
		<div>
			{error && <div className="gsm-notice is-error">{error}</div>}

			<div className="gsm-panel">
				<h2>Add Category / Tag</h2>
				<form className="gsm-inline" onSubmit={add}>
					<input
						type="text"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="Name (e.g. Restaurants)"
						style={{ flex: "1 1 260px", padding: "6px 8px" }}
					/>
					<select value={type} onChange={(e) => setType(e.target.value)} style={{ padding: "6px 8px" }}>
						<option value="category">Category</option>
						<option value="tag">Tag</option>
					</select>
					<button type="submit" className="gsm-btn is-primary">
						Add
					</button>
				</form>
			</div>

		{groups.map((g) => {
			const rows = (terms || []).filter((t) => t.type === g.key);
			return (
				<div className="gsm-panel" key={g.key}>
					<h2>{g.label}</h2>
					{terms === null ? (
						<p className="gsm-empty">Loading…</p>
					) : rows.length === 0 ? (
						<p className="gsm-empty">No {g.label.toLowerCase()} yet.</p>
					) : (
						<table className="gsm-table">
							<thead>
								<tr>
									<th>Name</th>
									<th>Slug</th>
									<th>Markers</th>
									<th style={{ width: 100 }}>Actions</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((t) => (
								<tr key={t.id}>
									<td>{t.name}</td>
									<td>
										<code className="gsm-shortcode">{t.slug}</code>
									</td>
									<td>{t.marker_count}</td>
									<td>
										<button
											type="button"
											className="gsm-btn is-destructive"
											onClick={() => remove(t.id, t.name)}
										>
											Delete
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
					)}
				</div>
			);
		})}
		</div>
	);
}
