import { useCallback, useEffect, useState } from "react";
import { MapPin, Plus, Save, Trash2, X } from "lucide-react";
import { useConfirm } from "./Dialog.jsx";
import { api } from "../api.js";
import PinBuilder from "./PinBuilder.jsx";

const GROUPS = [
	{ key: "category", label: "Categories" },
	{ key: "tag", label: "Tags" },
];

export default function CategoryManager() {
	const [terms, setTerms] = useState(null);
	const [name, setName] = useState("");
	const [type, setType] = useState("category");
	const [edit, setEdit] = useState(null);
	const [notice, setNotice] = useState("");
	const [error, setError] = useState("");
	const [confirm, confirmDialog] = useConfirm();

	const load = useCallback(() => {
		api.listTerms().then(setTerms).catch((e) => setError(e.message));
	}, []);

	useEffect(load, [load]);

	const run = async (task) => {
		setNotice("");
		setError("");
		try {
			await task();
			load();
		} catch (e) {
			setError(e.message);
		}
	};

	const add = (e) => {
		e.preventDefault();
		if (!name.trim()) return;
		run(async () => {
			await api.createTerm({ name: name.trim(), type });
			setName("");
		});
	};

	const save = (e) => {
		e.preventDefault();
		run(async () => {
			const payload = { name: edit.name };
			if (edit.type === "category") {
				payload.slug = edit.slug;
				payload.default_pin_json = edit.default_pin || {};
			}
			setEdit(await api.updateTerm(edit.id, payload));
			setNotice("Saved");
		});
	};

	const remove = async () => {
		const yes = await confirm({
			title: `Delete ${edit.type}?`,
			message: `"${edit.name}" will be removed. Markers keep their data.`,
			action: "Delete",
		});
		if (!yes) return;
		run(async () => {
			await api.deleteTerm(edit.id);
			setEdit(null);
		});
	};

	return (
		<div>
			{error && <div className="gsm-notice is-error">{error}</div>}
			<div className="gsm-head">
				<h2>Categories &amp; tags</h2>
			</div>

			<div className="gsm-terms">
				<div>
					<form className="gsm-panel gsm-inline" onSubmit={add}>
						<input type="text" aria-label="Name" placeholder="Name (e.g. Restaurants)" value={name} onChange={(e) => setName(e.target.value)} />
						<select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)}>
							<option value="category">Category</option>
							<option value="tag">Tag</option>
						</select>
						<button type="submit" className="gsm-btn is-primary"><Plus size={16} aria-hidden="true" />Add</button>
					</form>

					{GROUPS.map((g) => {
						const rows = (terms || []).filter((t) => t.type === g.key);
						return (
							<div className="gsm-panel" key={g.key}>
								<h2>{g.label}</h2>
								{terms === null ? (
									<p className="gsm-empty">Loading…</p>
								) : rows.length === 0 ? (
									<p className="gsm-empty">No {g.label.toLowerCase()} yet.</p>
								) : (
									rows.map((t) => (
										<button
											key={t.id}
											type="button"
											className={"gsm-term" + (edit && edit.id === t.id ? " is-selected" : "")}
											onClick={() => { setEdit(t); setNotice(""); setError(""); }}
										>
											<strong>{t.name}</strong>
											<code className="gsm-shortcode">{t.slug}</code>
											<span>{t.marker_count} markers</span>
										</button>
									))
								)}
							</div>
						);
					})}
				</div>

				{edit ? (
					<form className="gsm-panel" onSubmit={save}>
						<h2>Edit {edit.type}</h2>
						<div className="gsm-field">
							<label htmlFor="gsm-term-name">Name</label>
							<input id="gsm-term-name" type="text" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
						</div>
						<div className="gsm-field">
							<label htmlFor="gsm-term-slug">Slug</label>
							<input id="gsm-term-slug" type="text" value={edit.slug} disabled={edit.type === "tag"} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} />
						</div>
						{edit.type === "category" &&
							(edit.default_pin ? (
								<>
									<PinBuilder pin={edit.default_pin} onChange={(pin) => setEdit({ ...edit, default_pin: pin })} />
									<button type="button" className="gsm-btn" onClick={() => setEdit({ ...edit, default_pin: null })}><X size={16} aria-hidden="true" />Remove default pin</button>
								</>
							) : (
								<button type="button" className="gsm-btn" onClick={() => setEdit({ ...edit, default_pin: { shape: "teardrop", fill: "#0f6b5c", stroke: "#ffffff" } })}><MapPin size={16} aria-hidden="true" />Add default pin</button>
							))}
						<div className="gsm-inline gsm-actions">
							<button type="submit" className="gsm-btn is-primary"><Save size={16} aria-hidden="true" />Save {edit.type}</button>
							<button type="button" className="gsm-btn is-destructive" onClick={remove}><Trash2 size={16} aria-hidden="true" />Delete</button>
							{notice && <span role="status">{notice}</span>}
						</div>
					</form>
				) : (
					<div className="gsm-panel">
						<p className="gsm-empty">Select a category or tag to edit it.</p>
					</div>
				)}
			</div>
			{confirmDialog}
		</div>
	);
}
