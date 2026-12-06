---
name: frosted-ui-adherence
description: >-
  Strictly implements Wildwood Design System (Midnight Navy · Frosted Glassmorphism UI +
  Mobile Layout Architecture, or any code-first design system GitHub repo, with optional Figma
  layout reference) into a web application with continuous linting, exact CSS/SVG refraction
  mechanics, concentric corner parity, bilateral symmetry, and mobile ergonomics checks. Use
  whenever the user asks to implement a UI from the wildwood-design-system GitHub repo (and/or
  Figma file) or wants strict design-system adherence, uniformity, and symmetry enforcement.
---

# Frosted UI Adherence & Implementation Skill

Use this runbook to implement a **Midnight Navy · Frosted Glassmorphism** interface with **zero visual drift**, **strict uniformity & symmetry**, and **real browser optical CSS/SVG mechanics**.

> **Code-First Architecture:** A GitHub design system repository (default: `https://github.com/wildwoodai/wildwood-design-system`) is the **primary canonical source of truth** because Figma cannot natively represent `mask-composite: exclude` specular rims, mathematical Convex Squircle SVG `<feDisplacementMap>` refraction, chained `backdrop-filter` pipelines, `overflow: clip` sticky corner preservation, edge-to-edge mobile chrome collapse, or `prefers-reduced-transparency` fallbacks. If the user *also* provides a Figma file URL, inspect Figma for screen structure/copy, while strictly enforcing the repository's CSS/SVG optics, tokens, symmetry rules, mobile laws, and automated linter.

---

## Mandatory 5-Phase Constant-Checking Workflow

Never skip straight to coding. Execute these five phases in order and **run the static conformance linter after every single file edit**.

### Phase 0 · Ingest Canonical Source of Truth
1. **Locate or fetch the Design System Repo:**
   - Use the GitHub repo URL provided by the user (default: `https://github.com/wildwoodai/wildwood-design-system`).
   - If not already cloned locally, clone a read-only reference copy into a scratch/temp folder (e.g., `git clone --depth 1 <repo-url>`) or inspect its raw files.
2. **Read the canonical spec files from the repo before touching application code:**
   - `tokens/tokens.json` — exact hex colors, alpha cushions, concentric radii, spacing, heights, and mobile tokens.
   - `src/midnight-frosted.css` — canonical CSS classes, `1px` specular rims, symmetry grids, mobile chrome collapse & bottom nav, and reduced-transparency fallbacks.
   - `src/convex-squircle-refract.js` — low monochrome Convex Squircle refraction engine (`scale 6–8px`, zero RGB split).
   - `docs/DESIGN_SYSTEM.md`, `docs/MOBILE_DESIGN_AND_HEURISTICS.md`, `docs/DESIGN_ENFORCEMENT_HEURISTICS.md`, `docs/OPTICS_AND_CSS_ARCHITECTURE.md`, and `docs/UNIFORMITY_AND_SYMMETRY.md`.
   - Confirm `bin/audit-design-system.mjs` is runnable (`node <repo>/bin/audit-design-system.mjs --self-test`).
3. **Optional Figma Pass (ONLY if the user supplied a Figma URL):**
   - Load the `figma-design-to-code` skill if reading a Figma screen via MCP.
   - Extract content hierarchy, copy, and component inventory from Figma — **never** let Figma-exported CSS override this skill's optical rules, concentric radii, or bilateral symmetry.
4. Read [references/OPTICS_AND_UNIFORMITY_CHECKLIST.md](./references/OPTICS_AND_UNIFORMITY_CHECKLIST.md) for the exact CSS/SVG recipes and 12-point verification checklist.

### Phase 1 · Pre-Flight Geometry & Symmetry Lock (Before Writing Code)
Before writing or editing UI files, explicitly map every element you will build to these 5 hard invariants:
1. **Three-Layer Material Boundary:**
   - Outer stage: Deep Midnight Navy (`#051122 → #091d38 → #040d1b`). Never pastel baby blue.
   - Wayfinding chrome (shell, sidebar, sticky header, floating dock, segmented pills): Frosted Alabaster (`rgba(247,250,254,0.80→0.68)`) or optional Smoked Navy sidebar (`rgba(10,27,54,0.86→0.90)`).
   - Content work area (cards, forms, photo queues, calendars, invoices, modals): **100% Solid `#ffffff`** with `1px solid #e2eaf3`. Never blur behind content cards.
2. **Concentric Corner Parity (ZERO Mixed Families):**
   - **Family A · Architectural ($R_{\text{outer}} = R_{\text{inner}} + P$):** Shell / Modal (`14px`) → Solid Pane / Cards (`10px`) → Toolbar Buttons, Inputs & Nav Rows (`8px`) → Calendar Chips (`7px`) → Thumbnails (`5px`).
   - **Family B · Capsule-in-Capsule (`9999px`):** Floating Bottom Docks (`9999px`) → Segmented Pill Tracks (`9999px`) → Active Thumbs (`9999px`) & Buttons inside Floating Docks (`9999px`) & Status Pills (`9999px`).
   - NEVER wrap `9999px` pills inside a `14px` rectangular dock; NEVER place an `8px` button inside a `9999px` dock.
3. **Strict Bilateral Symmetry & Equal Tracks:**
   - Every card grid / KPI strip / split form uses equal tracks: `grid-template-columns: repeat(N, minmax(0, 1fr))` + `align-items: stretch`.
   - Every card is `display: flex; flex-direction: column;` with uniform media `aspect-ratio` and bottom-pinned footers (`margin-top: auto`).
   - `padding-left === padding-right` on EVERY card, modal, panel, header, dock, pill track, and button.
   - Modals, `/login` cards, and floating docks are mathematically centered (`justify-content: center` / `left: 50%; transform: translateX(-50%)`) — NEVER hardcoded pixel `left` offsets.
4. **Sibling Control Uniformity:**
   - Every button, input, select, and date picker in the same row shares identical height (`36px` compact toolbar / `40px` forms / `44px` mobile), `align-items: center`, `1px` border, and identical corner family.
   - Primary CTAs use **Vibrant Royal Navy Frosted Glass** (`#1f5698 → #153d72`, hover `#2664ae → #194886`, text `#ffffff`) — NEVER neon cyan or bulbous glossy gradients.
5. **Shell Clipping & Mobile Architecture Safeguards:**
   - Outer `.frosted-shell` / `.mf-shell` MUST use **`overflow: clip`** (NEVER `overflow: hidden`) on desktop/tablet.
   - On phones (`<= 768px`): collapse app-shell bezels edge-to-edge (`0px` stage/shell padding, `16px` `<main>` pad), mount fixed `.mf-bottom-nav` and `<dialog>` drawers **outside** `.mf-shell`, apply `svg { flex-shrink: 0; }`, enforce `>= 44px` touch targets + `16px` input font floor, auto-center active horizontal subnav tabs via `track.scrollLeft`, and use 2×2 KPI grids with odd-last full-span (`docs/MOBILE_DESIGN_AND_HEURISTICS.md`).

### Phase 2 · Implement Using Real Browser Optics
1. Import or port `src/midnight-frosted.css` (custom properties, `1px` `mask-composite: exclude` specular rims, milky pill cushion `rgba(255,255,255,0.74→0.64)`, floating dock `0.84→0.74`, and `@media (prefers-reduced-transparency: reduce)` + `@media (prefers-reduced-motion: reduce)`).
2. For floating docks and frosted pill tracks, wire `src/convex-squircle-refract.js` (`initFrostedRefraction({ mode: 'low' })`) — single monochrome `<feDisplacementMap>` at `scale 6–8px` max, **ZERO RGB chromatic aberration**, with a clean `Low Refraction | Pure Frost` toggle when appropriate.
3. Keep all creation/edit/settings flows in centered `14px` `<Modal>` dialogs or dedicated routes — never inline page-expanding forms.

### Phase 3 · Constant Incremental Lint Loop (After EVERY File Edit!)
Do NOT wait until all files are written to check adherence. Immediately after creating or modifying ANY stylesheet, component, or HTML file, run:

```bash
node <design-system-repo>/bin/audit-design-system.mjs --strict <changed-file-1> <changed-file-2>
```

*(Also run your project's workspace design-audit script if configured.)*
- **Gate:** **0 errors** required before proceeding to the next component or file.
- If ANY error fires (`LEGACY_HEX_ZERO`, `NO_RGB_CHROMATIC_ABERRATION`, `NO_THICK_GLASS_BEVEL`, `NO_OVERFLOW_HIDDEN_ON_SHELL`, `CONCENTRIC_DOCK_PARITY`, `CANONICAL_RADIUS_SCALE`, `SYMMETRIC_HORIZONTAL_PADDING`, `NO_UNEQUAL_CARD_GRID_TRACKS`, `NO_HARDCODED_DOCK_LEFT_OFFSET`, `NO_INLINE_MIN_HEIGHT_OVERRIDE`, `REDUCED_TRANSPARENCY_REQUIRED`, `NO_PASTEL_OR_NEON_ON_FROSTED`), fix it immediately and re-run the linter until it reports `0 error(s)`.

### Phase 4 · Live Computed-DOM Audit & Dual-Viewport `2×` Retina Visual Sign-Off
Static linting alone cannot catch cascading CSS collisions, flex-crushed pills, or visual compositing glitches. Before reporting completion:
1. Run the project's typecheck/build (`npm run typecheck` or equivalent).
2. Run the bundled live headless-Chrome computed-DOM auditor across **Desktop (`1440×900`)**, **Narrow (`900×900`)**, and **Mobile (`390×844`)** (or activate the bundled `ui-craft-enforcer` skill):
   ```bash
   node <design-system-repo>/bin/audit-ui-dom.mjs --base "<url>" --routes "<routes>" --crops --strict
   ```
3. Visually inspect the `2×` Retina `1:1` component crops (`violations/*.png`, `spotlights/*.png`) and full desktop + narrow/mobile screenshots (both top-of-page and scrolled states) against every item in the **12-Point Sign-Off Checklist** in [references/OPTICS_AND_UNIFORMITY_CHECKLIST.md](./references/OPTICS_AND_UNIFORMITY_CHECKLIST.md). If ANY corner is pointed or square, ANY pill wraps or stretches, ANY card row is uneven, ANY pill text washes out over scrolled photography, or ANY toolbar button misaligns, fix it and re-verify!
