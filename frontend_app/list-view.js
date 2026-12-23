/** Location list. Cards are buttons, so they work with a keyboard. */

import { renderPinDataUrl } from './pin-renderer.js';
import { el } from './filter-panel.js';

export const directionsUrl = (m) => `https://www.openstreetmap.org/directions?to=${m.lat}%2C${m.lng}`;

export function createListView(container, { terms, onCardClick, showLinks }) {
	const names = {};
	terms.forEach((t) => t.type === 'category' && (names[t.id] = t.name));
	const root = el('div', 'gsm-list');
	container.appendChild(root);
	let selected = null;

	function mark() {
		root.querySelectorAll('.gsm-card').forEach((c) => c.classList.toggle('is-selected', c.dataset.markerId === selected));
	}

	function render(visible, distances) {
		root.innerHTML = '';
		if (!visible.length) {
			root.appendChild(el('p', 'gsm-list-empty', 'No locations match. Try another search or choose All.'));
			return;
		}
		visible.forEach((m) => {
			const card = el('article', 'gsm-card');
			card.dataset.markerId = m.id;
			const main = el('button', 'gsm-card-main');
			main.type = 'button';
			const img = el('img', 'gsm-card-pin');
			img.src = renderPinDataUrl(m.pin || {});
			img.alt = '';
			const body = el('span', 'gsm-card-body');
			body.appendChild(el('strong', 'gsm-card-title', m.title || 'Untitled'));
			const text = m.address || String((m.popup && m.popup.body) || '').replace(/<[^>]*>/g, '').slice(0, 140);
			if (text) body.appendChild(el('span', 'gsm-card-text', text));
			const meta = (m.category_ids || []).map((id) => names[id]).filter(Boolean);
			if (distances) meta.push(`${distances[m.id].toFixed(1)} km`);
			meta.forEach((x) => body.appendChild(el('span', 'gsm-card-chip', x)));
			main.append(img, body);
			main.addEventListener('click', () => {
				select(m.id);
				onCardClick(m.id);
			});
			card.appendChild(main);
			if (showLinks) {
				const link = el('a', 'gsm-card-link', 'Get directions');
				link.href = directionsUrl(m);
				link.target = '_blank';
				link.rel = 'noopener noreferrer';
				card.appendChild(link);
			}
			root.appendChild(card);
		});
		mark();
	}

	function select(id) {
		selected = id;
		mark();
		const card = root.querySelector('.gsm-card.is-selected');
		// Scroll the list only, never the whole page.
		if (card) root.parentNode.scrollTop = card.offsetTop - root.parentNode.offsetTop;
	}

	return { render, select };
}
