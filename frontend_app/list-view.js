/**
 * Location card list. Synced with the shared filter state;
 * clicking a card focuses the marker on the map (when mounted).
 */

import { renderPinDataUrl } from './pin-renderer.js';

export function createListView(container, { markers, terms, onCardClick }) {
	const categoryById = {};
	terms.forEach((t) => {
		if (t.type === 'category') {
			categoryById[t.id] = t;
		}
	});

	const root = document.createElement('div');
	root.className = 'gsm-list';
	container.appendChild(root);

	function render(visible) {
		root.innerHTML = '';

		if (!visible.length) {
			const empty = document.createElement('p');
			empty.className = 'gsm-list-empty';
			empty.textContent = 'No locations match the current filters.';
			root.appendChild(empty);
			return;
		}

		visible.forEach((marker) => {
			const card = document.createElement('article');
			card.className = 'gsm-card';
			card.dataset.markerId = marker.id;

			const img = document.createElement('img');
			img.className = 'gsm-card-pin';
			img.src = renderPinDataUrl(marker.pin || {});
			img.alt = '';
			card.appendChild(img);

			const body = document.createElement('div');
			body.className = 'gsm-card-body';

			const h = document.createElement('h4');
			h.className = 'gsm-card-title';
			h.textContent = marker.title || 'Untitled';
			body.appendChild(h);

			if (marker.popup && marker.popup.body) {
				const p = document.createElement('p');
				p.className = 'gsm-card-text';
			p.textContent = String(marker.popup.body).replace(/<[^>]*>/g, '').slice(0, 140);
				body.appendChild(p);
			}

			const cats = (marker.category_ids || []).map((id) => categoryById[id]).filter(Boolean);
			if (cats.length) {
				const chips = document.createElement('div');
				chips.className = 'gsm-card-chips';
				cats.forEach((c) => {
					const s = document.createElement('span');
					s.className = 'gsm-card-chip';
					s.textContent = c.name;
					chips.appendChild(s);
				});
				body.appendChild(chips);
			}

			card.appendChild(body);

			card.addEventListener('click', () => {
				if (onCardClick) {
					onCardClick(marker.id);
				}
			});

			root.appendChild(card);
		});
	}

	return { element: root, render };
}
