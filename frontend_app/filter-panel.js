/**
 * Filter panel: category checkboxes + tag toggles + reset.
 * Emits predicate functions the engine applies to markers.
 */

export function createFilterPanel(container, { markers, terms, onChange }) {
	const state = { categories: new Set(), tags: new Set() };

	const categories = terms.filter((t) => t.type === 'category');
	const tagSlugs = new Set();
	markers.forEach((m) => (m.tags || []).forEach((t) => tagSlugs.add(t)));
	const tagTerms = terms.filter((t) => t.type === 'tag' && tagSlugs.has(t.slug));

	const root = document.createElement('div');
	root.className = 'gsm-filter-panel';

	const title = document.createElement('h3');
	title.className = 'gsm-filter-title';
	title.textContent = 'Filters';
	root.appendChild(title);

	if (categories.length) {
		root.appendChild(groupEl('Categories', categories.map((t) => checkboxItem(t.name, `cat-${t.id}`, (checked) => {
			checked ? state.categories.add(t.id) : state.categories.delete(t.id);
			broadcast();
		}))));
	}

	if (tagTerms.length) {
		root.appendChild(groupEl('Tags', tagTerms.map((t) => chipItem(t.name, () => {
			state.tags.has(t.slug) ? state.tags.delete(t.slug) : state.tags.add(t.slug);
			broadcast();
		}))));
	}

	const reset = document.createElement('button');
	reset.type = 'button';
	reset.className = 'gsm-reset-btn';
	reset.textContent = 'Reset Filters';
	reset.addEventListener('click', () => {
		state.categories.clear();
		state.tags.clear();
		root.querySelectorAll('input[type=checkbox]').forEach((i) => (i.checked = false));
		root.querySelectorAll('.gsm-chip.is-active').forEach((c) => c.classList.remove('is-active'));
		broadcast();
	});
	root.appendChild(reset);

	container.appendChild(root);

	function broadcast() {
		if (onChange) {
			onChange(buildPredicate());
		}
	}

	function buildPredicate() {
		return (marker) => {
			if (state.categories.size) {
				const ids = marker.category_ids || [];
				if (![...state.categories].some((id) => ids.includes(id))) {
					return false;
				}
			}
			if (state.tags.size) {
				const tags = marker.tags || [];
				if (![...state.tags].some((t) => tags.includes(t))) {
					return false;
				}
			}
			return true;
		};
	}

	function groupEl(label, children) {
		const group = document.createElement('div');
		group.className = 'gsm-filter-group';
		const h = document.createElement('h4');
		h.textContent = label;
		group.appendChild(h);
		children.forEach((c) => group.appendChild(c));
		return group;
	}

	function checkboxItem(label, id, onToggle) {
		const lab = document.createElement('label');
		lab.className = 'gsm-check';
		lab.htmlFor = id;
		const input = document.createElement('input');
		input.type = 'checkbox';
		input.id = id;
		input.addEventListener('change', (e) => onToggle(e.target.checked));
		const span = document.createElement('span');
		span.textContent = label;
		lab.appendChild(input);
		lab.appendChild(span);
		return lab;
	}

	function chipItem(label, onToggle) {
		const chip = document.createElement('button');
		chip.type = 'button';
		chip.className = 'gsm-chip';
		chip.textContent = label;
		chip.addEventListener('click', () => {
			chip.classList.toggle('is-active');
			onToggle();
		});
		return chip;
	}

	return { element: root, predicate: buildPredicate };
}
