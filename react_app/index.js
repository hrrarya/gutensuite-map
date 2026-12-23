import { createRoot } from "react-dom";
import Modal from "react-modal";
import App from "./App.jsx";
import { createHooks } from "@wordpress/hooks";

window.gutensuite_map_hooks = createHooks();

document.addEventListener("DOMContentLoaded", function () {
	const body = document.getElementById("gutensuite-map-body");
	if (!body) {
		return;
	}
	Modal.setAppElement(body);
	createRoot(body).render(<App />);
});
