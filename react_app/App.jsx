import { useState } from "react";
import { Map as MapIcon, Tags } from "lucide-react";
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
					{[["maps", "Maps", MapIcon], ["categories", "Categories & tags", Tags]].map(([id, label, Icon]) => (
						<button key={id} type="button" className={view === id ? "is-active" : ""} onClick={() => setView(id)}><Icon size={17} aria-hidden="true" />{label}</button>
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
