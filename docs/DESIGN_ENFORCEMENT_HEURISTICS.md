# Wildwood Design System — LLM Enforcement Heuristics (`v2027.4`)

> **Why this document exists:** AI coding assistants frequently drift from design guidelines when rules are written as subjective prose (*"clean frosted glass, subtle rounded corners, nice blue buttons, responsive mobile"*). This document establishes **8 engineering heuristics** (desktop + mobile), a **paired `DO / NEVER` anti-pattern table**, and **two deterministic automated gates** — static source linting (`bin/audit-design-system.mjs`, 15 rule families) plus live headless-Chrome computed-DOM auditing (`bin/audit-ui-dom.mjs`, 23 desktop + mobile rules) — that make visual craft objective, repeatable, and machine-verifiable on every turn.
>
> **Dedicated Mobile Playbook:** See [`docs/MOBILE_DESIGN_AND_HEURISTICS.md`](./MOBILE_DESIGN_AND_HEURISTICS.md) for all 8 Mobile Design Laws and 10 paired Mobile `DO / NEVER` anti-patterns.

---

## The 7 LLM Adherence Heuristics

### Heuristic 1 · Quantify Everything — Ban Subjective Adjectives in Rules
- **Failure Mode:** Saying *"use soft rounded corners"* causes an agent to mix `12px`, `16px`, `20px`, and `9999px` arbitrarily across sibling controls.
- **Enforcement:** Replace every aesthetic adjective with exact numeric specifications in [`docs/DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) and [`tokens/tokens.json`](../tokens/tokens.json): Architectural ladder `{14, 10, 8, 7, 5}px` (plus `13px`/`9px` flush inner border subtractions) vs Capsule `9999px`; exact hex stops `#051122`, `#1f5698 → #153d72`, `#f7fafe`, `#ffffff`; exact padding `20px / 16px / 24px`; exact heights `36px / 40px / 44px`.

### Heuristic 2 · Mathematical Geometry Invariants Over Component-by-Component Memorization
- **Failure Mode:** Even with a token list, LLMs forget to match nested elements (e.g., placing `9999px` segmented pill toggles inside a `14px` rectangular bottom dock, or leaving a `0px` square-cornered dark header inside a padded rounded card).
- **Enforcement:** Encode explicit mathematical invariants enforced in both `bin/audit-design-system.mjs` and `bin/audit-ui-dom.mjs`:
  1. **Architectural Concentric Law:** $R_{\text{outer}} = R_{\text{inner}} + P$ (nested shells, panes, cards, buttons, chips, and thumbnails shrink monotonically along `14 → 10 → 8 → 7 → 5`, with $R_{\text{inner}} \le R_{\text{outer}}$).
  2. **Capsule-in-Capsule Parity Law:** If ANY inner control is a `9999px` pill/toggle inside a floating dock or segmented bar, the outer dock AND every sibling button inside it MUST also be `9999px`.
  3. **Bilateral Symmetry Law:** `|paddingLeft - paddingRight| <= 2px`, equal fractional card grid tracks `repeat(N, minmax(0, 1fr))`, stretched equal row heights (`<= 5px` drift), and single-line centered bubbles (`|leftGap - rightGap| <= 8px`).

### Heuristic 3 · Paired `DO / NEVER` Concrete Anti-Patterns (Derived from Real Failure Cases)
LLMs respond far more reliably to explicit negative constraints paired with the exact positive replacement. Every recurring failure mode is locked down below:

| Failure Mode (What Agents Accidentally Do) | NEVER Write | ALWAYS Write Instead |
|---|---|---|
| **Boxy Dock Around Capsule Toggles** | `.frosted-float { border-radius: 14px; }` wrapping `9999px` pill tracks + `8px` button | `.mf-floating-dock { border-radius: 9999px; }` wrapping `9999px` pill tracks + `9999px` capsule CTA |
| **Pointed Upper-Left Corner on Narrow Screens** | `.mf-shell { overflow: hidden; }` (breaks `position: sticky` + leaves sharp unclipped top-left corner below `1024px`) | `.mf-shell { overflow: clip; border-radius: 14px; }` + responsive topbar `border-radius: 13px 13px 0 0` |
| **Square Dark Bar Floating Inside Rounded Card** | Parent card has `padding: 16px; border-radius: 10px;` while child header has `border-radius: 0` | Flush child (`padding: 0; overflow: clip` on parent + `border-radius: 9px 9px 0 0` on header) OR concentric `border-radius: 8px` on inset bar |
| **Flex-Crushed Multi-Line or Stretched Pills** | Status badge shrinks into 2 left-aligned lines with right-side void or stretches to `width: 100%` | `display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; flex-shrink: 0; width: fit-content;` |
| **Fake Thick Bevel / Picture-Frame Glass** | `border: 3px solid rgba(255,255,255,0.8); box-shadow: inset 0 0 0 4px ...;` | Paper-thin `1px` specular rim (`mask-composite: exclude`) + subtle `1px` outer hairline |
| **Rainbow Chromatic Aberration ("Cheap Liquid Glass")** | SVG `<feColorMatrix>` splitting Red/Green/Blue channels at `scale="24"` | Single monochrome Convex Squircle `<feDisplacementMap scale="6">` to `8`, **0 RGB split** |
| **Washed-Out Transparent Pill Tracks** | `background: rgba(255,255,255,0.22);` (unreadable over dark scrolled photos) | Milky frosted cushion `linear-gradient(180deg, rgba(255,255,255,0.74), rgba(242,247,253,0.64))` |
| **Bulbous Glossy / Neon Cyan CTA** | `linear-gradient(180deg, #38bdf8, #0ea5e9)` with heavy dome inset gloss | Vibrant Royal Navy frosted glass `linear-gradient(180deg, rgba(31,86,152,0.92), rgba(21,61,114,0.96))` |
| **Pastel Baby-Blue Frosted Backdrop** | `background: linear-gradient(#d8ecfc, #eaf4fd);` behind frosted workspace | Deep Midnight Navy `linear-gradient(155deg, #051122 0%, #091d38 48%, #040d1b 100%)` |
| **Glass-on-Glass Content Fatigue** | Translucent blurred cards behind photo grids, tables, or forms | Frosted Chrome ONLY for wayfinding; **100% Solid `#ffffff`** for all content panes & cards |
| **Lopsided / Asymmetric Card Grids & Padding** | `grid-template-columns: 1.3fr 0.8fr 1fr;` or `padding: 16px 24px 16px 12px;` | Equal tracks `repeat(N, minmax(0, 1fr))` + `align-items: stretch` + bilateral symmetry (`padding-left === padding-right`) |
| **Misaligned Sibling Toolbar Controls** | `34px` button next to `40px` select or `style={{ minHeight: 48 }}` override | Uniform sibling height (`36px` toolbar / `40px` forms / `44px` mobile), `align-items: center`, identical corner family |
| **Eyeballed Off-Center Floating Dock** | `.mf-floating-dock { left: 360px; }` (drifts off-center at other viewports) | Mathematical centering (`left: 50%; transform: translateX(-50%);` or `margin-inline: auto; justify-content: center;`) |
| **Mobile Triple-Bezel Crush & Untrapped Bottom Nav** | Keeping 4 nested desktop bezels on `390px` phones or placing `.bottom-nav` inside `overflow: clip` shells with `.shell > * { position: relative; }` | Edge-to-edge mobile chrome collapse (`0px` outer pad, `16px` `<main>` pad), fixed bottom nav mounted outside shell, `svg { flex-shrink: 0; }`, `44px` touch floor, `16px` mobile input floor, auto-centered subnavs, and 2×2 KPI grids with odd-last full-span (see [`MOBILE_DESIGN_AND_HEURISTICS.md`](./MOBILE_DESIGN_AND_HEURISTICS.md)) |

### Heuristic 4 · Two-Layer Deterministic Automated Verification Gate (Static + Live Runtime)
LLMs self-correct near-100% of violations when deterministic CLI tools print exact `file:line` or DOM selector rule IDs and exit non-zero:

1. **Layer 1 — Static Source Linter (`bin/audit-design-system.mjs`, Node `>= 20`, 15 rule families):**
   Run after **every** CSS/HTML/TSX file edit:
   ```bash
   node ./bin/audit-design-system.mjs --strict path/to/changed-file.css
   node ./bin/audit-design-system.mjs --self-test
   ```
   Catches `LEGACY_HEX_ZERO`, `NO_PASTEL_OR_NEON_ON_FROSTED`, `NO_RGB_CHROMATIC_ABERRATION`, `LOW_REFRACTION_SCALE_CAP`, `NO_THICK_GLASS_BEVEL`, `NO_OVERFLOW_HIDDEN_ON_SHELL`, `CONCENTRIC_DOCK_PARITY`, `CANONICAL_RADIUS_SCALE`, `SYMMETRIC_HORIZONTAL_PADDING`, `NO_UNEQUAL_CARD_GRID_TRACKS`, `NO_HARDCODED_DOCK_LEFT_OFFSET`, `NO_INLINE_MIN_HEIGHT_OVERRIDE`, `REDUCED_TRANSPARENCY_REQUIRED`, `REDUCED_MOTION_REQUIRED`, `MOBILE_FIXED_NAV_OVERRIDDEN`, `MOBILE_INPUT_FONT_BELOW_16PX`, and `MOBILE_DRAWER_ROW_TOO_SHORT`.

2. **Layer 2 — Live Headless-Chrome Computed-DOM Auditor (`bin/audit-ui-dom.mjs`, Node `>= 22`, 23 Desktop + Mobile runtime rules):**
   Static CSS linters cannot detect cascading legacy stylesheet collisions, flex-crushed multi-line bubbles, crushed 3px mobile SVG icons, offscreen active tabs, untrapped bottom bars, uneven rendered card heights, or clipped tracks. Run the live CDP auditor across desktop, narrow, and mobile viewports (plus interactive tabs/dropdowns):
   ```bash
   node ./bin/audit-ui-dom.mjs \
     --base "http://localhost:3000" \
     --routes "/,/pricing,/dashboard" \
     --viewports "1440x900,900x900,390x844" \
     --crops \
     --strict
   ```
   Catches `NO_SQUARE_BOXES`, `OFF_SCALE_RADIUS`, `PILL_WRAPPED_MULTILINE`, `BUBBLE_ASYMMETRIC_WASTED_SPACE`, `STRETCHED_PILL_WASTED_SPACE`, `CONCENTRIC_CORNER_PARITY`, `ASYMMETRIC_HORIZONTAL_PADDING`, `OFF_CENTER_ELEMENT`, `SIBLING_BUTTON_HEIGHT_MISMATCH`, `UNEVEN_ROW_OR_SPLIT_HEIGHT`, `HOLLOW_UPPER_RIGHT_HEADER`, `EXCESSIVE_INTERNAL_CARD_VOID`, `COMPACT_BAR_ORPHAN_WRAP`, `DOCUMENT_HORIZONTAL_OVERFLOW`, `ELEMENT_CLIPPED_OVERFLOW`, `FORBIDDEN_BRAND_COLOR`, `THICK_BORDER_VIOLATION`, `MOBILE_BOTTOM_NAV_NOT_FIXED`, `MOBILE_CHROME_WIDTH_CRUSH`, `MOBILE_ACTIVE_TAB_OFFSCREEN`, `MOBILE_CRUSHED_SVG_ICON`, `MOBILE_INPUT_ZOOM_FLOOR`, `MOBILE_ORPHAN_KPI_CELL`, `MOBILE_TOUCH_TARGET_TOO_SMALL`, and `MOBILE_HERO_BELOW_FOLD`. See [`skill/ui-craft-enforcer/references/UI_GEOMETRY_RULES.md`](../skill/ui-craft-enforcer/references/UI_GEOMETRY_RULES.md) and [`docs/MOBILE_DESIGN_AND_HEURISTICS.md`](./MOBILE_DESIGN_AND_HEURISTICS.md).

### Heuristic 5 · Always-On Workspace Rule Injection (`GEMINI.md` / `AGENTS.md`)
Place your project's non-negotiable numeric design laws directly inside your repo's root `GEMINI.md` or `AGENTS.md` (and install the bundled `frosted-ui-adherence` + `ui-craft-enforcer` skills) so every new AI coding session inherits exact tokens and gates automatically without waiting for manual reminders.

### Heuristic 6 · Multi-Viewport `2×` Retina + `1:1` Zoomed Component Inspection
Zoomed-out full-page screenshots hide subtle defects like `0px` square inset headers, `2px` button height drift, or 2-line squashed badges. Before shipping any visual change:
- Audit across **Desktop (`1440×900`)**, **Narrow (`900×900`)**, and **Mobile (`390×844`)** at `2×` Retina scale (including scrolled state and interactive tabs/menus).
- Visually inspect every `1:1` zoomed crop in `<out>/violations/*.png` and `<out>/spotlights/*.png` generated by `bin/audit-ui-dom.mjs --crops`.

### Heuristic 7 · Copy-Pasteable Prompt Guardrail for Complex UI Tasks
Drop this guardrail into your project's `GEMINI.md` / `AGENTS.md` or complex UI prompts:

```text
Follow Wildwood Design System (v2027.4 — Midnight Navy · Frosted Glassmorphism + Mobile Laws) strictly:
1. Declare your Corner Radius Family (Architectural 14→10→8→7→5px vs Capsule 9999px) and equal grid tracks before editing.
2. Use ONLY Midnight Navy (#051122–#091d38), Royal Navy CTA (#1f5698→#153d72), Frosted Alabaster chrome, and Solid #ffffff content.
3. On mobile (<= 768px): collapse app-shell bezels edge-to-edge, mount fixed bottom nav outside overflow:clip shells, enforce >= 44px touch targets & 16px input font floor, apply svg { flex-shrink: 0 }, auto-center active horizontal tabs, and use 2x2 KPI grids with odd-last full-span.
4. Run `node bin/audit-design-system.mjs --strict <changed-files>` after every edit (0 errors).
5. Run `node bin/audit-ui-dom.mjs --base <url> --crops --strict` across 1440x900, 900x900, and 390x844, inspect the 1:1 Retina crops, and fix 100% of violations before reporting done.
```
