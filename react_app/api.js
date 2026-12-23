/**
 * Thin REST client. Nonce-based cookie auth via X-WP-Nonce.
 */

const CFG = window.gutensuiteMapAdmin || { restUrl: "/wp-json/gutensuite-map/v1/", restNonce: "" };

/** restUrl may itself carry a query string (plain permalinks: index.php?rest_route=...),
 * so extra params must be joined with "&", not "?". */
function buildUrl(path, params = {}) {
	const qs = new URLSearchParams(params).toString();
	if (!qs) return CFG.restUrl + path;
	return `${CFG.restUrl}${path}${CFG.restUrl.includes("?") ? "&" : "?"}${qs}`;
}

async function request(path, { params, ...options } = {}) {
	const res = await fetch(buildUrl(path, params), {
		...options,
		headers: {
			"Content-Type": "application/json",
			"X-WP-Nonce": CFG.restNonce,
			Accept: "application/json",
			...(options.headers || {}),
		},
	});

	const data = await res.json().catch(() => ({}));

	if (!res.ok) {
		throw new Error((data && data.message) || `Request failed (${res.status})`);
	}
	return data;
}

export const api = {
	listMaps: () => request("maps", { params: { status: "all" } }).then((d) => d.maps || []),
	getMap: (id) => request(`maps/${id}`).then((d) => d.map),
	createMap: (title) => request("maps", { method: "POST", body: JSON.stringify({ title }) }).then((d) => d.map),
	updateMap: (id, payload) => request(`maps/${id}`, { method: "PUT", body: JSON.stringify(payload) }).then((d) => d.map),
	deleteMap: (id) => request(`maps/${id}`, { method: "DELETE" }),

	listMarkers: (mapId) => request(`maps/${mapId}/markers`).then((d) => d.markers || []),
	createMarker: (mapId, payload) => request(`maps/${mapId}/markers`, { method: "POST", body: JSON.stringify(payload) }).then((d) => d.marker),
	updateMarker: (markerId, payload) => request(`markers/${markerId}`, { method: "PUT", body: JSON.stringify(payload) }).then((d) => d.marker),
	deleteMarker: (markerId) => request(`markers/${markerId}`, { method: "DELETE" }),

	listTerms: () => request("terms").then((d) => d.terms || []),
	createTerm: (payload) => request("terms", { method: "POST", body: JSON.stringify(payload) }).then((d) => d.term),
	updateTerm: (id, payload) => request(`terms/${id}`, { method: "PUT", body: JSON.stringify(payload) }).then((d) => d.term),
	deleteTerm: (id) => request(`terms/${id}`, { method: "DELETE" }),
};

/** Marker ids arrive as "m_<dbId>"; REST routes want the raw integer. */
export function numericId(markerId) {
	return String(markerId).replace(/^m_/, "");
}
