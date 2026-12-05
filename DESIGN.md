# Design System: Codespace Control

## 1. Visual Theme & Atmosphere
A utilitarian, cockpit-grade developer control surface for starting, monitoring, and stopping the `Dcode9/antigravity-devbox` GitHub Codespace (`cs.d-verse.in`). Built with quiet hardware-console restraint: sharp radii, hairline 1px structural borders instead of drop shadows, tabular monospace telemetry, and zero decorative clutter.

Synthesizes rules from all 10 design skill repositories (`hallmark`, `ui-ux-pro-max-skill`, `taste-skill`, `scroll-world`, `jakubkrehel/skills`, `frontend-slides`, `diagram-design`, `archify`, `ai-website-cloner-template`, and `stitch-skills`).

## 2. Color Palette & Roles
Every color is declared in `:root` in `app/globals.css` with zero hardcoded literals outside `:root`:
- **Graphite Canvas** (`#0E1013`) — Primary application background (never pure `#000000`).
- **Console Surface** (`#15181D`) — Primary panel background.
- **Elevated Well** (`#1C2028`) — Secondary schematic well, code chip, and confirmation strip background.
- **Hairline Border** (`#272D37`) — 1px structural dividers and control edges.
- **Strong Border** (`#38414F`) — Hover and interactive control borders.
- **Chalk Ink** (`#ECEFF4`) — Primary text and display headings.
- **Muted Slate** (`#9AA5B4`) — Secondary labels, descriptions, and telemetry keys.
- **Signal Emerald** (`#1F7A53` fill / `#4EC38E` readable ink) — Single primary accent for running state, primary Start action, and focus rings.
- **Semantic Amber** (`#D89B38`) — Transitioning or unknown instance states (paired with icon and label).
- **Semantic Crimson** (`#B83B3B` fill / `#F08A8A` readable ink) — Strictly reserved for destructive Stop confirmation and recoverable error banners.

## 3. Typography Rules
- **UI & Headings:** `IBM Plex Sans` — Clean technical grotesk, sentence-case labels, never tracked all-caps eyebrows.
- **Telemetry & Code:** `IBM Plex Mono` with `font-variant-numeric: tabular-nums` — Reserved strictly for codespace slugs, machine types, timestamps, and CLI commands.
- **Banned:** `Inter`, generic system defaults, serif fonts in developer cockpit UI.

## 4. Component Stylings
- **Buttons:** Sharp `6px` radius, minimum `44px` height, explicit `transform` and `background-color` transitions (never `transition: all`), tactile `scale(0.97)` active press, three-channel `:disabled` styling, instant `:focus-visible` outline.
- **Destructive Action (Stop):** Two-step inline confirmation (`Stop codespace` reveals `Confirm stop` + `Cancel`) to prevent accidental session termination.
- **Status Indicator:** Multi-channel pill combining semantic color, distinct inline SVG icon, and explicit state text (never a decorative dot or color alone).
- **Loading & Error States:** Dimension-matched skeletal shimmer bars on initial load; inline `role="alert"` error banner with an explicit `Retry` recovery button.
- **Boot Flow Diagram:** Orthogonal 3-node inline SVG schematic following `diagram-design` and `archify` restraint (4px grid, crisp 1px hairlines, single focal accent).

## 5. Layout & Accessibility
- Asymmetric 2-column desktop workspace (`minmax(0, 1.2fr) minmax(0, 0.8fr)`) capped at `1040px` centered; clean single-column collapse below `820px` down to `320px`.
- `overflow-x: clip` on both `html` and `body`, `min-height: 100dvh`, skip-to-main link, `prefers-reduced-motion: reduce` fallback, `@media (hover: hover)` hover gating.

## 6. Anti-Patterns (Banned)
- No `Inter`, no pure `#000000`, no purple-to-blue gradients, no neon outer glows, no emoji UI icons, no arrows glued to link text, no invented metrics, and no `transition: all`.
