/**
 * Renders canonical pin_json into inline SVG markup.
 * Shapes: teardrop | circle | square | pill
 * Icons: small built-in path library.
 * Used by the Leaflet driver (L.divIcon) and the list view.
 */

const ICONS = {
	store: 'M7 4h10l1 2h1.5c.8 0 1.5.7 1.5 1.5V20H3V7.5C3 6.7 3.7 6 4.5 6H6l1-2zm2 2H7.9L7 8v10h10V8l-.9-2H9zM9 10a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
	home: 'M12 3l9 8h-3v10h-4v-6h-4v6H6V11H3l9-8z',
	coffee: 'M4 6h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V6zm14 1h1.5a2.5 2.5 0 0 1 0 5H18V7zM4 19h15v2H4v-2z',
	parking: 'M6 4h7a5 5 0 0 1 0 10h-3v6H6V4zm4 3v4h3a2 2 0 0 0 0-4h-3z',
	star: 'M12 2l3 6.5 7 .8-5.2 4.7 1.5 7-6.3-3.6L5.7 21l1.5-7L2 9.3l7-.8L12 2z',
	info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
	restaurant: 'M5 3h2v8h2V3h2v8h2V3h2v8a4 4 0 0 1-3 3.9V21h-2v-6.1A4 4 0 0 1 5 11V3zm14 0h2v6a4 4 0 0 1-2 3.5V21h-2V3z',
	walk: 'M13 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM9 22l2-7-2-1-2 3-2-1 2-4 4-2 3 3 4 1v2h-4l-2-3-1 4 2 1-2 4H9z',
	pharmacy: 'M5 3h14v4h3v5a5 5 0 0 1-5 5h-1v4h-2v-4H9v4H7v-4H6a5 5 0 0 1-5-5V7h3V3zm2 2v10h8V5H7z',
	pin: 'M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
};

const SHAPES = {
	teardrop: {
		viewBox: '0 0 36 48',
	path: 'M18 1C9.7 1 3 7.7 3 16c0 10.8 15 31 15 31s15-20.2 15-31C33 7.7 26.3 1 18 1z',
		size: { w: 36, h: 48 },
		iconPos: { x: 18, y: 17, scale: 0.62 },
	},
	circle: {
		viewBox: '0 0 36 36',
		path: 'M18 2a16 16 0 1 1 0 32 16 16 0 0 1 0-32z',
		size: { w: 36, h: 36 },
		iconPos: { x: 18, y: 18, scale: 0.62 },
	},
	square: {
		viewBox: '0 0 36 36',
		path: 'M4 4h28v28H4z',
		rx: 4,
		size: { w: 36, h: 36 },
		iconPos: { x: 18, y: 18, scale: 0.62 },
	},
	pill: {
		viewBox: '0 0 52 24',
		path: 'M12 2h28a10 10 0 0 1 0 20H12A10 10 0 0 1 12 2z',
		size: { w: 52, h: 24 },
		iconPos: { x: 16, y: 12, scale: 0.5 },
	},
};

/**
 * Build the SVG markup for a canonical pin object.
 *
 * @param {Object} pin { shape, fill, stroke, icon, label }
 * @returns {string} SVG markup
 */
export function renderPinSvg(pin) {
	const shape = SHAPES[pin.shape] || SHAPES.teardrop;
	const fill = pin.fill || '#2563eb';
	const stroke = pin.stroke || '#ffffff';
	const { viewBox, size } = shape;

	const parts = [];

	if (shape.rx) {
		parts.push(`<rect x="1" y="1" width="${parseInt(viewBox.split(' ')[2], 10) - 2}" height="${parseInt(viewBox.split(' ')[3], 10) - 2}" rx="${shape.rx}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="2"/>`);
	} else {
		parts.push(`<path d="${shape.path}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="2"/>`);
	}

	if (pin.icon && ICONS[pin.icon]) {
		parts.push(iconMarkup(pin.icon, fill, shape.iconPos));
	}

	if (pin.label) {
		parts.push(labelMarkup(pin.label, shape));
	}

	return `<svg class="gsm-pin" viewBox="${viewBox}" width="${size.w}" height="${size.h}" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>`;
}

function iconMarkup(icon, fill, pos) {
	const scale = pos.scale;
	return (
		`<g transform="translate(${pos.x - 12 * scale} ${pos.y - 12 * scale}) scale(${scale})">` +
		`<path d="${ICONS[icon]}" fill="${contrastColor(fill)}"/></g>`
	);
}

function labelMarkup(label, shape) {
	const y = shape.size.h > 30 ? shape.size.h - 8 : shape.size.h / 2 + 3;
	return `<text x="${shape.size.w / 2}" y="${y}" text-anchor="middle" font-size="9" font-weight="700" fill="${contrastColor(shape.fill ? '#000' : '#000')}" style="fill:#fff;stroke:#000;stroke-width:0;">${esc(String(label).slice(0, 3))}</text>`;
}

/**
 * White or black depending on the fill luminance.
 */
function contrastColor(hex) {
	const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
	if (!m) {
		return '#ffffff';
	}
	const n = parseInt(m[1], 16);
	const lum = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
	return lum > 140 ? '#111827' : '#ffffff';
}

function esc(s) {
	return String(s).replace(/[&<>"']/g, (c) => ({
		'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
	}[c]));
}

/**
 * Data URL form (used by list-view chips / admin previews).
 */
export function renderPinDataUrl(pin) {
	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderPinSvg(pin))}`;
}
