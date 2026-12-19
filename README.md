# Gutensuite Map

Provider-agnostic WordPress mapping plugin. OpenStreetMap via Leaflet is the default provider (v1.0); additional providers (Google Maps, Mapbox, MapLibre) plug in through the provider registry.

## Features

- **Custom tables** (`wp_gsm_maps`, `wp_gsm_markers`, `wp_gsm_terms`, `wp_gsm_marker_terms`) with `dbDelta` install + version-gated upgrades; data preserved on deactivation, markers cascade-deleted with their map.
- **Canonical Provider Schema v1.0.0** — every payload is normalized and validated (coordinate range checks, popup kses, SVG pin sanitizing) before storage and before frontend hydration.
- **REST API** (`gutensuite-map/v1`): maps / markers / terms CRUD with `manage_options` write permission; public read endpoint `/maps/{id}/render` returns the provider-transformed payload the frontend engine hydrates from.
- **Admin builder (React)**: maps list, map settings (provider, tiles, viewport, layout, theme tokens, controls), marker editor with Leaflet canvas (click-to-add, drag-to-move), pin builder with live SVG preview, categories & tags manager.
- **Frontend engine (vanilla JS)**: `[gutensuite-map]` shortcode renders a shell that fetches the render endpoint and mounts the provider driver — map / list / split layouts, filter panel (categories + tags), themed via `--gsm-*` CSS custom properties.
- **SVG pins** — 4 shapes, built-in icon library, custom colors, labels; the same renderer is shared by frontend, admin canvas and list view.

## Install

1. Clone/copy the plugin into `wp-content/plugins/gutensuite-map`.
2. `composer install` (or use the committed `vendor/`) so `GutenSuiteMap\` PSR-4 autoloading is available.
3. `yarn install && yarn build` — produces:
   - `assets/js/gutensuite-map.core.min.js` (+ `.css`, `.asset.php`) — admin React app
   - `assets/js/gutensuite-map.frontend.min.js` — frontend engine (Leaflet bundled from npm)
4. Activate the plugin in wp-admin. Tables are created on activation.

## Usage

Create a map under **GutenSuite Map** (top-level admin menu), add markers by clicking the canvas, then embed:

```
[gutensuite-map id=1]
```

Shortcode attributes:

| Attribute | Values | Purpose |
|---|---|---n| `id` | int | Map to render (required) |
| `mode` | `map` / `list` / `split` | Layout override |
| `height` | e.g. `480px`, `70vh` | Shell height |
| `provider` | provider id | Provider override (default `osm_leaflet`) |
| `categories` | comma-separated slugs | Category pre-filter |
| `filters` | `true` / `false` | Show filter panel |

## Extending — add a provider

Implement `GutenSuiteMap\Providers\ProviderInterface` and register it:

```php
add_action('gutensuite_map_register_providers', function ($registry) {
    $registry->register(new MyProvider());
});
```

Each provider declares its default config, transforms canonical schema data into whatever its frontend driver expects, and lists the asset handles it needs. A matching frontend driver registers with `registerDriver(id, factory)` in `frontend_app/adapter.js`.

## Security

- Writes require `manage_options` + `wp_rest` nonce (cookie auth).
- Marker popups sanitized with a kses whitelist; rendered content is escaped client-side.
- `SvgSanitizer` whitelists tags/attributes, strips `on*` handlers and external `href`s, requires `viewBox`.
- Frontend assets are enqueued only on pages that actually render the shortcode.

## License

GPL-3.0+
