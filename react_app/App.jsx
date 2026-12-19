import { useState } from "react";
import MapsList from "./components/MapsList.jsx";
import MapBuilder from "./components/MapBuilder.jsx";
import CategoryManager from "./components/CategoryManager.jsx";

export default function App() {
	const [view, setView] = useState("maps");
	const [editingMapId, setEditingMapId] = useState(0);

	return (
		<div className="gsm-admin">
			<header className="gsm-admin-header">
				<h1>GutenSuite Map</h1>
				<nav className="gsm-admin-nav">
					<button
						type="button"
						className={view === "maps" || view === "builder" ? "is-active" : ""}
						onClick={() => setView("maps")}
					>
						Maps
					</button>
					<button
						type="button"
						className={view === "categories" ? "is-active" : ""}
						onClick={() => setView("categories")}
					>
						Categories & Tags
					</button>
				</nav>
			</header>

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
		</div>
	);
}
