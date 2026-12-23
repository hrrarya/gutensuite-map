/** Search, "Near me" and filter chips. Emits a marker predicate. */

export function el(tag, className, text) {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text) node.textContent = text;
	return node;
}

export function createFilterPanel(container, { markers, terms, onChange, onLocate }) {
	const state = { query: '', categories: new Set(), tags: new Set() };
	const names = {};
	terms.forEach((t) => t.type === 'category' && (names[t.id] = t.name));
	const usedIds = new Set(markers.flatMap((m) => m.category_ids || []));
	const usedTags = new Set(markers.flatMap((m) => m.tags || []));

	const root = el('div', 'gsm-filter-panel');
	const search = el('input', 'gsm-search');
	search.type = 'search';
	search.placeholder = 'Search locations';
	search.setAttribute('aria-label', 'Search locations');
	search.addEventListener('input', () => {
		state.query = search.value.trim().toLowerCase();
		broadcast();
	});

	const near = el('button', 'gsm-chip gsm-near', 'Near me');
	near.type = 'button';
	near.addEventListener('click', () => {
		const fail = () => (near.textContent = 'Location unavailable');
		if (!navigator.geolocation) return fail();
		navigator.geolocation.getCurrentPosition((p) => onLocate({ lat: p.coords.latitude, lng: p.coords.longitude }), fail);
	});

	const chips = el('div', 'gsm-chips');
	const all = chip(`All ${markers.length}`, () => {
		state.categories.clear();
		state.tags.clear();
	});
	terms.forEach((t) => {
		if (t.type === 'category' && usedIds.has(t.id)) chip(t.name, () => toggle(state.categories, t.id), () => state.categories.has(t.id));
		if (t.type === 'tag' && usedTags.has(t.slug)) chip(t.name, () => toggle(state.tags, t.slug), () => state.tags.has(t.slug));
	});
	const refresh = [];
	root.append(search, near, chips);
	container.appendChild(root);
	sync();

	function toggle(set, value) {
		set.has(value) ? set.delete(value) : set.add(value);
	}

	function chip(label, action, isOn) {
		const b = el('button', 'gsm-chip', label);
		b.type = 'button';
		b.isOn = isOn || (() => !state.categories.size && !state.tags.size);
		b.addEventListener('click', () => {
			action();
			sync();
			broadcast();
		});
		chips.appendChild(b);
		return b;
	}

	function sync() {
		[...chips.children].forEach((b) => {
			b.classList.toggle('is-active', b.isOn());
			b.setAttribute('aria-pressed', String(b.isOn()));
		});
	}

	function broadcast() {
		onChange((m) => {
			const text = [m.title, m.address, m.popup && m.popup.title, m.popup && m.popup.body, ...(m.category_ids || []).map((id) => names[id])]
				.join(' ')
				.toLowerCase();
			return (
				text.includes(state.query) &&
				(!state.categories.size || (m.category_ids || []).some((id) => state.categories.has(id))) &&
				(!state.tags.size || (m.tags || []).some((t) => state.tags.has(t)))
			);
		});
	}
}
