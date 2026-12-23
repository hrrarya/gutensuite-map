import { useState } from "react";
import MapsList from "./components/MapsList.jsx";
import MapBuilder from "./components/MapBuilder.jsx";
import CategoryManager from "./components/CategoryManager.jsx";

export default function App() {
	const [view, setView] = useState("maps");
	const [editingMapId, setEditingMapId] = useState(0);

	return (
		<div className="gsm-admin">
			<aside className="gsm-rail">
				<h1>GutenSuite Map</h1>
				<nav>
					{[["maps", "Maps"], ["categories", "Categories & tags"]].map(([id, label]) => (
						<button key={id} type="button" className={view === id ? "is-active" : ""} onClick={() => setView(id)}>{label}</button>
					))}
				</nav>
			</aside>
			<main className="gsm-main">
			{view === "maps" && (
				<MapsList
						onEdit={(id) => {
							setEditingMapId(id);
							setView("builder");
						}}
					/>
				)}

			{view === "builder" && (
				<MapBuilder mapId={editingMapId} onBack={() => setView("maps")} />
				)}

			{view === "categories" && <CategoryManager />}
			</main>
		</div>
	);
}
