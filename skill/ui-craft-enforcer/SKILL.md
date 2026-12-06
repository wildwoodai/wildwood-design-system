---
name: ui-craft-enforcer
description: >-
  Strictly enforces your brand guide, design system, bilateral symmetry,
  uniform controls, zero unexpected square corners, single-line centered
  bubbles/pills, and zero wasted space using a live headless-Chrome
  computed-DOM auditor and 1:1 zoomed component crop inspection. Use whenever
  building, editing, reviewing, or auditing ANY UI page, component, or
  stylesheet — or when the user asks to verify UI adherence across a website
  or web application.
---

# UI Craft Enforcer — Live Computed-DOM Symmetry & Design-System Gate

Static CSS linters and zoomed-out full-page screenshots routinely miss rendered layout defects:
- Legacy stylesheet `padding` exposing a `0px` square-cornered dark header bar inside a rounded card
- Flex-shrunk capsule pills wrapping onto 2–4 left-aligned lines with dead empty space on the right
- Stretched `width: 100%` badges inside flex columns on mobile
- Uneven side-by-side card heights (`diff > 4px`) and hollow upper-right section headers
- Off-scale legacy border radii (`6px`, `12px`, `16px`, `24px`) and banned legacy brand colors leaking from older stylesheets

This skill makes visual sloppiness **mechanically detectable and unshippable**. Whenever you touch ANY UI or audit a site, execute all 5 phases in strict order and do **NOT** claim completion until the live computed-DOM auditor reports **`0 violation(s)`** and you have visually inspected `1:1` zoomed component crops.

---

## Mandatory 5-Phase Enforcement Loop

### Phase 1 · Load Project Design Rules & Configure the Auditor
1. Read the project's canonical brand guide, design tokens, and workspace rules (e.g., `GEMINI.md`, `AGENTS.md`, `docs/DESIGN_SYSTEM.md`, or `ui-craft.config.json`).
2. Read [references/UI_GEOMETRY_RULES.md](./references/UI_GEOMETRY_RULES.md) for the mathematical thresholds behind all 11 runtime DOM rules.
3. If the repository does not yet have a `ui-craft.config.json`, pass CLI flags (`--routes`, `--radii`, `--forbidden-colors`, `--viewports`) or create a project config modeled on [examples/ui-craft.config.example.json](./examples/ui-craft.config.example.json).

### Phase 2 · Static Lint & Typecheck Gate
Run the project's existing static design linter (such as `bin/audit-design-system.mjs --strict` when using Midnight Frosted UI) / CSS linter and typecheck (if configured) before live browser inspection, fixing 100% of static errors first.

### Phase 3 · Live Headless-Chrome Computed-DOM Audit (All Routes + Interactive States + 3 Viewports)
Run [scripts/audit-ui-dom.mjs](./scripts/audit-ui-dom.mjs) against a live local dev server or staging/production URL across **Desktop (`1440×900`)**, **Narrow (`900×900`)**, and **Mobile (`390×844`)**:

```bash
node scripts/audit-ui-dom.mjs \
  --base "http://localhost:3000" \
  --routes "/,/pricing,/dashboard" \
  --viewports "1440x900,900x900,390x844" \
  --out "/tmp/ui-craft-audit" \
  --crops \
  --strict
```

*(Or `--config ./ui-craft.config.json --crops --strict`.)*

The auditor inspects **every visible DOM element** at runtime (plus interactive tabs, dropdowns, and disclosures) for:
1. **`NO_SQUARE_BOXES`** — Zero `0px` square corners on inset cards, headers, banners, drawers, inputs, calendar cells, or buttons that are not flush-clipped by a rounded parent.
2. **`OFF_SCALE_RADIUS`** — Zero off-scale computed border radii outside your approved architectural ladder (default `{5, 7, 8, 9, 10, 13, 14}px`) or full capsule (`>= min(w,h)/2`).
3. **`PILL_WRAPPED_MULTILINE`**, **`BUBBLE_ASYMMETRIC_WASTED_SPACE`**, & **`STRETCHED_PILL_WASTED_SPACE`** — Every status pill, badge, chip, and eyebrow must hug its text symmetrically, stay centered, avoid right-side dead space, and keep compact pills on a single line (`white-space: nowrap; flex-shrink: 0`).
4. **`CONCENTRIC_CORNER_PARITY`** — Never mix rectangular buttons inside capsule (`9999px`) tracks or larger-radius children inside smaller-radius architectural containers.
5. **`ASYMMETRIC_HORIZONTAL_PADDING`** — `|paddingLeft - paddingRight| <= 2.5px` on cards, sheets, buttons, badges, pills, headers, modals, and docks.
6. **`UNEVEN_ROW_OR_SPLIT_HEIGHT`** & **`SIBLING_BUTTON_HEIGHT_MISMATCH`** — Multi-column cards and desktop split sections must stretch to equal row height (`<= 5px` drift); sibling buttons in the same row must match height (`<= 2px`).
7. **`HOLLOW_UPPER_RIGHT_HEADER`**, **`EXCESSIVE_INTERNAL_CARD_VOID`**, & **`OFF_CENTER_ELEMENT`** — Zero narrow left-anchored section headers leaving a hollow upper-right void, zero `> 78px` blank internal vertical pockets in stretched cards, and mathematically centered axes.
8. **`COMPACT_BAR_ORPHAN_WRAP`** — Zero single-word orphaned second lines inside dark header bars or compact preview headers.
9. **`DOCUMENT_HORIZONTAL_OVERFLOW`** & **`ELEMENT_CLIPPED_OVERFLOW`** — Strictly `0px` horizontal document overflow and zero unintended clipping on nav tracks, preset bars, or pills.
10. **`FORBIDDEN_BRAND_COLOR`** & **`THICK_BORDER_VIOLATION`** — Zero banned legacy/off-brand computed RGB values and zero borders thicker than `--max-border` (default `2px`, with optional `4px` left rail on open `<details>` accordions).
11. **`MOBILE_BOTTOM_NAV_NOT_FIXED`**, **`MOBILE_CHROME_WIDTH_CRUSH`**, **`MOBILE_ACTIVE_TAB_OFFSCREEN`**, **`MOBILE_CRUSHED_SVG_ICON`**, **`MOBILE_INPUT_ZOOM_FLOOR`**, **`MOBILE_ORPHAN_KPI_CELL`**, **`MOBILE_TOUCH_TARGET_TOO_SMALL`**, & **`MOBILE_HERO_BELOW_FOLD`** — Enforces all 8 Wildwood Mobile Laws at `390×844`: fixed bottom nav inside viewport bottom, `>= 76%` usable mobile `<main>` width, active horizontal tabs scrolled into view, zero `< 10px` crushed SVG icons, `>= 16px` mobile input fonts, zero odd half-width KPI orphans, and `>= 42px` (`44px` target) touch controls.

### Phase 4 · Mandatory `1:1` Zoomed Visual Component Inspection
**Never trust zoomed-out full-page thumbnails alone.** Small headers, pills, dropdowns, and inset bars look acceptable when shrunk to 20% scale while hiding glaring corner or alignment flaws.
1. Inspect `summary.json` in `--out` to group every violation by root cause.
2. Visually open and inspect the `2×` Retina **`1:1` zoomed crops**:
   - Every violation crop in `<out>/violations/*.png`
   - Every spotlight component crop in `<out>/spotlights/*.png`
3. Verify each finding carefully: fix every real CSS/layout defect at its root cause, and only add an `--ignore` selector if a flagged element is genuinely non-UI physical artwork (such as a framed print mockup or canvas chart).

### Phase 5 · Fix-All & Zero-Violation Re-Verification Loop
1. Fix **100%** of real violations at their CSS/JSX root cause (watch especially for legacy stylesheets leaking `padding`, `border-radius`, or colors into newer components).
2. Re-run Phase 2 (static linter + typecheck) AND Phase 3 (`audit-ui-dom.mjs --crops --strict`).
3. Visually re-inspect the fixed `1:1` spotlight crops to confirm pixel-level craft.
4. **Hard Exit Gate:** Do NOT finish until `audit-ui-dom.mjs --strict` exits **`0`** (`0 violation(s)`) across all audited routes, interactive states, and viewports, and all tests/builds pass cleanly.
