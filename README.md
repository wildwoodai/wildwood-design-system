# Wildwood Design System (`v2027.4`)

### Midnight Navy · Frosted Glassmorphism UI, Mobile Layout Architecture & LLM Design Enforcement Suite

[![License: MIT](https://img.shields.io/badge/License-MIT-1f5698.svg)](./LICENSE)
[![Live Demos](https://img.shields.io/badge/Live%20Demos-GitHub%20Pages-091d38.svg)](https://wildwoodai.github.io/wildwood-design-system/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-08182e.svg)](./package.json)

One unified, zero-dependency MIT open-source repository combining:
1. **The Wildwood Design System (`v2027.4` · Midnight Navy · Frosted Glassmorphism)** — machine-readable desktop & mobile tokens, canonical CSS, low monochrome Convex Squircle SVG refraction (zero rainbow RGB chromatic aberration), paper-thin `1px` specular rims, concentric corner parity, bilateral symmetry, and working zero-build HTML demos.
2. **Mobile Layout Architecture & Heuristics (`docs/MOBILE_DESIGN_AND_HEURISTICS.md`)** — 8 production-hardened mobile laws covering edge-to-edge chrome collapse (`<= 768px`), fixed thumb-zone bottom navigation, `44px` touch ergonomics, `16px` iOS anti-zoom input floor, anti-crush SVG icons, auto-centered snap-scroll subnavs with dynamic edge fades, compact 2×2 KPI grids with odd-last full-span, and symmetric mobile action grids.
3. **LLM Design-System Enforcement Heuristics & Rules** — quantified geometry laws, paired `DO / NEVER` concrete anti-patterns, and copy-pasteable workspace guardrails (`docs/DESIGN_SYSTEM.md`, `docs/DESIGN_ENFORCEMENT_HEURISTICS.md`, `docs/MOBILE_DESIGN_AND_HEURISTICS.md`).
4. **Two Zero-Dependency Automated Auditors** — a **static source linter** (`bin/audit-design-system.mjs`, **15 rule families** / 17 self-test assertions) and a **live headless-Chrome computed-DOM auditor** (`bin/audit-ui-dom.mjs`, **23 desktop + mobile runtime rules** with `2×` Retina `1:1` PNG crops).
5. **Two Bundled AI Coding Agent Skills** — `frosted-ui-adherence` (design-system implementation) and `ui-craft-enforcer` (live computed-DOM visual craft gate, usable with Wildwood Design System or any custom design system).

> **Try It Live Right Now (Zero Build Step):**
> - **[Interactive Website Landing Demo](./demos/website-landing.html)** ([Live](https://wildwoodai.github.io/wildwood-design-system/demos/website-landing.html)) — How to apply Wildwood Design System to any marketing, SaaS, or product website.
> - **[Interactive Web App Workspace Demo](./demos/scheduler-workspace.html)** ([Live](https://wildwoodai.github.io/wildwood-design-system/demos/scheduler-workspace.html)) — Full multi-view web application with Frost/Navy rail toggle, solid content pane, and floating capsule dock.
> - **[Interactive Components, Optics & Symmetry Lab](./index.html)** ([Live](https://wildwoodai.github.io/wildwood-design-system/)) — Test low refraction vs. pure frost, concentric corners, equal-height grids, forms, accordions, and modals live.

---

## Inspirations, Companies & People Behind This Design System

Midnight Frosted UI synthesizes ideas from several companies, designers, and open-source engineers whose work pushed glass and frosted interfaces forward, while intentionally toning down heavy "Liquid Glass" effects so real users can read and work comfortably all day.

| Inspiration / Creator | What Inspired Us | How Midnight Frosted UI Adapts It |
|---|---|---|
| **Apple** *(iOS, macOS & visionOS Human Interface Guidelines)* | The foundational principle that **translucency is for wayfinding chrome** (sidebars, headers, floating docks) while **reading and work surfaces stay crisp and solid**, along with concentric nested corner geometry ($R_{\text{outer}} = R_{\text{inner}} + P$) and first-class `prefers-reduced-transparency` / `prefers-reduced-motion` accessibility. | Enforces a strict **three-layer stack**: Deep Midnight Navy outer stage → Frosted Alabaster chrome (or optional Smoked Navy rail) → **100% solid `#ffffff` content plane**. |
| **[kube.io](https://kube.io/blog/liquid-glass-css-svg/)** *("Liquid Glass in the Browser: Refraction with CSS and SVG")* | Mathematical surface-height modeling using the **Convex Squircle** function $y = (1 - (1 - x)^4)^{1/4}$ and signed-distance-field (SDF) normal maps to generate real SVG `<feDisplacementMap>` optical refraction in the browser with a smooth flat center and zero inner crease lines. | Implements `src/convex-squircle-refract.js` directly from the Convex Squircle height profile so pill tracks and floating docks bend light gently along their outer rim without distorting text inside. |
| **[Nikita Delvin (`nikdelvin/liquid-glass`)](https://github.com/nikdelvin/liquid-glass)** | The chained CSS + SVG optical filter technique (`blur(2px) → feDisplacementMap → blur(18–24px)`) that eliminates harsh pixel stair-stepping and gives web glass an organic, frosted optical feel. | Keeps the chained blur pipeline, but deliberately strips out color-shifting RGB channel splitting (`<feColorMatrix>`) and caps displacement at **6–8px monochrome** (`Low Refraction`), paired with an instant **Pure Frost** mode. |
| **[Master.dev](https://blog.master.dev/liquid-glass-on-the-web/)** *("Liquid Glass on the Web")* | Practical engineering analysis of how SVG `backdrop-filter` behaves across Chromium, Safari, and Firefox, plus compositing performance limits and safe cross-browser fallbacks. | Ships automatic graceful degradation: Chromium gets subtle monochrome Convex Squircle refraction; Safari & Firefox receive crisp `-webkit-backdrop-filter: blur(...) saturate(140%)`; reduced-transparency users receive opaque high-contrast surfaces. |
| **Glassmorphism & Frosted UI Pioneers** *(including Michal Malewicz / Hype4 and modern spatial UI designers)* | Atmospheric depth over dark backdrops, subtle translucent borders, and visual calm across multi-panel layouts. | Replaces washed-out pastel backgrounds, noisy film grain, and thick bulbous bevels with a rich **Midnight Navy stage (`#051122 → #091d38`)**, **paper-thin `1px` diagonal specular rims** (`mask-composite: exclude`), **WCAG AAA ink (`#08182e`, 16.8:1)**, and machine-checked **bilateral symmetry**. |

---

## Why We Built This (The Impetus)

Many viral "Liquid Glass" experiments look eye-catching in isolation, yet quickly break down on real websites and SaaS products:
- **Heavy stepped bevels & double picture-frame borders** clutter toolbars and distract from content.
- **High-scale RGB chromatic aberration** creates rainbow edge fringing that causes eye fatigue.
- **Glass-on-glass layering** drops text and photography directly over blurry gradients, ruining legibility and color accuracy.
- **Mismatched corner geometry & runtime CSS leaks** — putting `9999px` pill switches inside `14px` rectangular docks, legacy stylesheet padding exposing `0px` square-cornered dark header bars inside rounded cards, flex-crushed 2-line pills with wasted right-side space, uneven card heights, or `overflow: hidden` breaking sticky sidebars and creating pointed corners — immediately undermine perceived craft.
- **AI coding assistants drift easily** when given only static mockups or subjective prose — because static screenshots cannot express `mask-composite: exclude` rims, SVG `<feDisplacementMap>` math, `overflow: clip` corner preservation, or `prefers-reduced-transparency` fallbacks, and zoomed-out full-page captures hide small defects.

**Midnight Frosted UI** packages the complete visual grammar, optical code, interactive demos, LLM adherence heuristics, static linter, live headless-Chrome computed-DOM auditor, and reusable AI agent skills into one drop-in MIT repository.

---

## Screenshots (`2×` Retina)

All screenshots below are captured directly from the brand-neutral interactive HTML demos in this repo (zero proprietary logos).

### 1. Website Landing Page Demo — Frosted Frames + Solid White Content Sheets (`1440×900`)
![Website Landing Page Desktop Hero](./assets/screenshots/website-landing-desktop.png)

### 2. Website Landing Page — Smoked Midnight Navy Anchor Band & Comparison Table (`1440×900`)
![Website Landing Page Smoked Midnight Navy Section](./assets/screenshots/website-landing-dark-band.png)

### 3. Website Landing Page — Responsive Mobile Collapse (`390×844`, `0px` Overflow)
![Website Landing Page Mobile](./assets/screenshots/website-landing-mobile.png)

### 4. Web App Workspace — Default Frosted Alabaster Chrome + Floating Capsule Dock (`1440×900`)
![Desktop Frosted Alabaster Chrome Workspace](./assets/screenshots/desktop-frosted-chrome.png)

### 5. Web App Workspace — Optional Midnight Navy Smoked Rail (`1440×900`)
![Midnight Navy Smoked Rail Workspace](./assets/screenshots/desktop-navy-rail.png)

### 6. Responsive Narrow Viewport (`900×800`) — Zero Pointed Upper-Left Corners (`overflow: clip`)
![Responsive Narrow Sidepane View](./assets/screenshots/narrow-responsive.png)

### 7. Interactive Component, Optics & Symmetry Lab (`index.html`)
![Interactive Components and Symmetry Lab](./assets/screenshots/components-lab.png)

---

## Interactive HTML Demos (Zero Build Step)

Clone the repo and open any file directly in Chrome, Safari, or Edge — or serve locally with `npx serve .` — or explore them live on GitHub Pages:

| Demo | Live Link | What You Can Try |
|---|---|---|
| [`demos/website-landing.html`](./demos/website-landing.html) | [Open Live Website Demo](https://wildwoodai.github.io/wildwood-design-system/demos/website-landing.html) | Complete product website template: sticky Frosted Alabaster header with concentric `9999px` nav pill track, `14px` frosted frames around `10px` solid white sheets, interactive hero preview region toggle, Smoked Midnight Navy comparison band, live **Monthly / Annual** pricing toggle, `4px` open-rail FAQ accordions, and a live **Low Refraction / Pure Frost / Solid Fallback** bottom dock. |
| [`demos/scheduler-workspace.html`](./demos/scheduler-workspace.html) | [Open Live Web App Demo](https://wildwoodai.github.io/wildwood-design-system/demos/scheduler-workspace.html) | Multi-page productivity app (*Lumen Workspace*): toggle **Frosted Alabaster vs. Midnight Navy Rail**, switch **Low Refraction vs. Pure Frost**, filter queues & visual calendar, and open centered `14px` modals. |
| [`index.html`](./index.html) | [Open Live Component Lab](https://wildwoodai.github.io/wildwood-design-system/) | Hands-on showcase of the palette, **Family A (Architectural) vs. Family B (Capsule `9999px`) Concentric Corner Parity**, equal-height symmetrical grids, uniform `40px` forms, accordions, and modals. |

---

## How to Use Midnight Frosted UI on Your Website or App

### Pattern A · Public Websites & Landing Pages

Drop `src/midnight-frosted.css` and `src/convex-squircle-refract.js` into any HTML, Next.js, Astro, React, or Vue site:

```html
<link rel="stylesheet" href="./src/midnight-frosted.css" />

<!-- 1. Sticky Frosted Alabaster Header with Concentric 9999px Nav Track -->
<header class="site-header">
  <a href="/" class="site-brand">Your Brand</a>
  <nav class="mf-pill-track" data-soft-refract="true" data-radius="9999" data-disp="6" data-blur="18">
    <a href="#features" class="mf-pill-item" data-active="true">Features</a>
    <a href="#pricing" class="mf-pill-item">Pricing</a>
    <a href="#faq" class="mf-pill-item">FAQ</a>
  </nav>
  <a href="#start" class="mf-btn mf-btn-primary">Get Started</a>
</header>

<!-- 2. Frosted Alabaster 14px Frame -> 100% Solid #ffffff 10px Content Sheet -->
<section class="site-band">
  <div class="site-frosted-frame">
    <div class="site-sheet">
      <h1>Atmospheric glass chrome. Razor-sharp readability.</h1>
      <div class="mf-card-grid-3">
        <article class="mf-card">...</article>
        <article class="mf-card">...</article>
        <article class="mf-card">...</article>
      </div>
    </div>
  </div>
</section>

<!-- 3. Optional Low Monochrome Convex Squircle Refraction -->
<script type="module">
  import { initFrostedRefraction } from './src/convex-squircle-refract.js';
  initFrostedRefraction({ mode: 'low' }); // 'low' | 'off'
</script>
```

### Pattern B · Web Applications & Dashboards

```html
<div class="mf-stage" data-chrome="light">
  <div class="mf-shell">
    <aside class="mf-sidebar">...</aside>
    <div class="mf-workspace-col">
      <header class="mf-topbar">
        <h1>Workspace</h1>
        <div class="mf-toolbar-group">
          <button class="mf-btn mf-btn-primary">Publish Now</button>
          <button class="mf-btn mf-btn-frosted">Schedule</button>
        </div>
      </header>
      <div class="mf-content-moat">
        <main class="mf-content-pane">
          <div class="mf-card-grid-3">...</div>
        </main>
      </div>
    </div>
  </div>

  <!-- Concentric 9999px Floating Capsule Dock -->
  <div class="mf-floating-dock-wrap">
    <div class="mf-floating-dock" data-soft-refract="true" data-radius="9999" data-disp="7" data-blur="20">
      <div class="mf-pill-track">
        <button class="mf-pill-item" data-active="true">Low Refraction</button>
        <button class="mf-pill-item" data-active="false">Pure Frost</button>
      </div>
      <div class="mf-dock-divider"></div>
      <button class="mf-btn mf-btn-primary">+ New Item</button>
    </div>
  </div>
</div>
```

---

## Mobile Layout Architecture & Heuristics (`<= 768px`)

Full specification: **[`docs/MOBILE_DESIGN_AND_HEURISTICS.md`](./docs/MOBILE_DESIGN_AND_HEURISTICS.md)**

Desktop frosted workspaces suffer severe regressions on `390×844` phones if desktop bezels simply stack vertically. Wildwood Design System solves mobile layout structurally with 8 hard laws:

1. **Edge-to-Edge Chrome Collapse (`.mf-stage--app` / `.mf-shell--app`):** Collapses outer desktop stage/moat bezels to `0px` on `<= 768px` (yielding `358px` usable width on `390px` phones instead of `238px`), while preserving Frosted Alabaster glass on the sticky `56px` top bar, fixed bottom tab bar, and slide-out drawer.
2. **Fixed Thumb-Zone Bottom Bar Outside `overflow: clip` (`.mf-bottom-nav`):** Always mount bottom nav and `<dialog>` drawers outside `.mf-shell` so `overflow: clip` and shell child rules never override `position: fixed`, with `calc(88px + env(safe-area-inset-bottom))` main clearance.
3. **Touch Floor (`>= 44px`) & iOS Anti-Zoom Floor (`16px`):** Every tappable control meets `44px` height; every mobile `<input>`, `<select>`, and `<textarea>` enforces `font-size: 16px`.
4. **Universal SVG Anti-Crush (`svg { flex-shrink: 0; }`):** Prevents flex containers from squishing icons into `3–7px` dots next to wrapped copy.
5. **Auto-Centered Snap-Scroll Subnavs (`.mf-subnav-scroll`):** Horizontally centers active tabs via `track.scrollLeft` on navigation (zero vertical jump) and renders `[data-overflow-start]` / `[data-overflow-end]` fade masks only when overflow exists.
6. **Compact 2×2 KPI Grids + Odd-Last Full-Span (`.mf-kpi-grid`):** Cuts vertical KPI towers in half and eliminates half-width 3rd-card orphans (`> :last-child:nth-child(odd) { grid-column: 1 / -1; }`).
7. **Symmetric 2-Column Mobile Action Bars (`.mf-action-grid`):** Replaces ragged flex-wrapped staircases with equal-width 2-column button grids where odd-count primary CTAs span full width cleanly.
8. **Opaque-Frosted Drawers (`.mf-mobile-drawer`) & Dot-Indicator Month Calendars:** `0.985` light / `0.98` navy drawer opacity eliminates underlying text bleed, with `44px` rows, `40px` select chevron clearance, and compact semantic dots in 7-column mobile calendar cells.

---

## Two-Layer Automated Enforcement Suite (Zero External Dependencies)

Run the entire verification suite (static **17-assertion** self-test + strict audit of this repo + live headless-Chrome **23-rule Desktop + Mobile** DOM self-test):

```bash
npm test
```

### Layer 1 · Static Source Conformance Linter (`bin/audit-design-system.mjs`, Node `>= 20`)

```bash
# Run built-in 17-assertion self-test + strict audit of this repo
npm run test:static

# Audit any project's CSS, HTML, or TSX files in strict v2027.4 mode
node ./bin/audit-design-system.mjs --strict /path/to/your-site/src
```

Checks **15 rule families** automatically:
1. `LEGACY_HEX_ZERO` — blocks off-palette legacy hexes
2. `NO_PASTEL_OR_NEON_ON_FROSTED` — bans pastel baby-blue outer backdrops & neon cyan CTAs
3. `NO_RGB_CHROMATIC_ABERRATION` — rejects `<feColorMatrix>` rainbow RGB channel splitting
4. `LOW_REFRACTION_SCALE_CAP` — caps monochrome `<feDisplacementMap>` at `<= 10px`
5. `NO_THICK_GLASS_BEVEL` — forbids `> 2px` glass bevel borders
6. `NO_OVERFLOW_HIDDEN_ON_SHELL` — enforces `overflow: clip` on frosted app shells
7. `CONCENTRIC_DOCK_PARITY` — enforces `9999px` capsule parity on floating docks
8. `CANONICAL_RADIUS_SCALE` — enforces `{0, 5, 7, 8, 10, 13, 14, 999, 9999}` in `--strict` mode
9. `SYMMETRIC_HORIZONTAL_PADDING` — enforces `padding-left === padding-right` on cards, modals, docks & buttons
10. `NO_UNEQUAL_CARD_GRID_TRACKS` — enforces equal fractional tracks in multi-column card grids
11. `NO_HARDCODED_DOCK_LEFT_OFFSET` — forbids eyeballed pixel `left:` on floating docks
12. `REDUCED_TRANSPARENCY_REQUIRED` / `REDUCED_MOTION_REQUIRED` / `NO_INLINE_MIN_HEIGHT_OVERRIDE`
13. `MOBILE_FIXED_NAV_OVERRIDDEN` — catches bottom nav forced to `position: relative/static` or blanket shell child rules
14. `MOBILE_INPUT_FONT_BELOW_16PX` — catches `< 16px` mobile form input fonts that trigger iOS Safari zoom
15. `MOBILE_DRAWER_ROW_TOO_SHORT` — catches `< 42px` mobile drawer navigation rows

### Layer 2 · Live Headless-Chrome Computed-DOM Auditor (`bin/audit-ui-dom.mjs`, Node `>= 22`)

Static CSS linters cannot catch cascading stylesheet collisions, flex-crushed multi-line pills, stretched mobile badges, crushed 3px SVG icons, offscreen active tabs, untrapped fixed bottom navs, uneven desktop card heights, hollow section headers, or clipped tracks. The built-in CDP auditor launches real Chrome/Chromium over native WebSocket (zero Playwright/Puppeteer install required), audits every visible element across Desktop (`1440×900`), Narrow (`900×900`), and Mobile (`390×844`) — including interactive tabs, menus, and drawers — and saves **`2×` Retina `1:1` zoomed PNG crops** of every violation and spotlight component.

```bash
# Run built-in live Chrome self-test verifying all 23 Desktop + Mobile rules against /bad & /good fixtures
npm run test:dom

# Audit any running local dev server or staging/production URL
node ./bin/audit-ui-dom.mjs \
  --base "http://localhost:3000" \
  --routes "/,/pricing,/dashboard" \
  --viewports "1440x900,900x900,390x844" \
  --radii "5,7,8,9,10,13,14" \
  --forbidden-colors "#4f46e5,#38bdf8,#0ea5e9" \
  --out "./ui-audit-report" \
  --crops \
  --strict

# Or use a project config file (see skill/ui-craft-enforcer/examples/ui-craft.config.example.json)
node ./bin/audit-ui-dom.mjs --config ./ui-craft.config.json --crops --strict
```

| Live Runtime Rule ID | What It Catches in the Browser |
|---|---|
| `NO_SQUARE_BOXES` | Visible painted/bordered cards, inset headers, banners, drawers, inputs, or buttons rendering with `0px` square corners when not flush-clipped by a rounded parent |
| `OFF_SCALE_RADIUS` | Computed `border-radius` outside your approved architectural ladder (default `{5, 7, 8, 9, 10, 13, 14}px`) or full capsule (`>= min(w,h)/2`) |
| `PILL_WRAPPED_MULTILINE` | Status pills, badges, or compact tags wrapping onto 2+ lines instead of staying crisp single-line |
| `BUBBLE_ASYMMETRIC_WASTED_SPACE` | Left-aligned text or lopsided empty pockets inside pills/bubbles (`|leftGap - rightGap| > 8px` via `Range.getClientRects()`) |
| `STRETCHED_PILL_WASTED_SPACE` | Flex-stretched badges, eyebrows, or chips stretching across a column instead of hugging content |
| `CONCENTRIC_CORNER_PARITY` | Rectangular buttons inside `9999px` capsule bars, or nested boxes with $R_{\text{inner}} > R_{\text{outer}}$ |
| `ASYMMETRIC_HORIZONTAL_PADDING` | Bilateral padding mismatch (`|paddingLeft - paddingRight| > 2.5px`) on cards, buttons, pills, headers, modals, and docks |
| `OFF_CENTER_ELEMENT` | Centered headers, floating docks, or `[data-ui-center]` blocks sitting visibly off-axis |
| `SIBLING_BUTTON_HEIGHT_MISMATCH` | Sibling buttons/inputs in the same horizontal row rendering at mismatched heights (`> 2.5px`) |
| `UNEVEN_ROW_OR_SPLIT_HEIGHT` | Side-by-side desktop grid columns or split panels with mismatched heights (`> 5px`) |
| `HOLLOW_UPPER_RIGHT_HEADER` | Narrow left-aligned section headers leaving an empty upper-right pocket on desktop |
| `EXCESSIVE_INTERNAL_CARD_VOID` | Giant vertical blank gaps (`> 78px`) inside stretched cards/panels |
| `COMPACT_BAR_ORPHAN_WRAP` | Single-word orphaned 2nd-line wraps in dark preview/card header bars |
| `DOCUMENT_HORIZONTAL_OVERFLOW` & `ELEMENT_CLIPPED_OVERFLOW` | Horizontal page overflow (`scrollWidth > innerWidth`) or unexpected clipping on non-scrollable nav/preset bars |
| `FORBIDDEN_BRAND_COLOR` & `THICK_BORDER_VIOLATION` | Banned legacy/off-brand computed RGB values and borders thicker than `--max-border` (default `2px`; `4px` left rail allowed on open `<details>`) |
| `MOBILE_BOTTOM_NAV_NOT_FIXED` | Mobile bottom navigation bar pushed out of fixed viewport bottom by shell overrides or `overflow: clip` |
| `MOBILE_CHROME_WIDTH_CRUSH` | Mobile `<main>` usable inner width crushed below `76%` of phone viewport due to stacked desktop bezels |
| `MOBILE_ACTIVE_TAB_OFFSCREEN` | Active tab inside a horizontally scrollable subnav/tablist clipped outside the visible track bounds |
| `MOBILE_CRUSHED_SVG_ICON` | Visible `<svg>` icon squished below `10px` inside a flex row due to missing `flex-shrink: 0` |
| `MOBILE_INPUT_ZOOM_FLOOR` | Visible mobile `<input>`, `<select>`, or `<textarea>` with computed `font-size < 15.5px` (triggers iOS Safari zoom) |
| `MOBILE_ORPHAN_KPI_CELL` | 2-column mobile KPI grid leaving an odd final KPI card stranded at half width instead of spanning `1 / -1` |
| `MOBILE_TOUCH_TARGET_TOO_SMALL` & `MOBILE_HERO_BELOW_FOLD` | Touch controls under `42px` (`44px` target) across buttons/tabs/segmented/drawer/bottom-nav or hero media/CTA pushed below the fold (`--check-mobile-hero`) |

---

## Using With AI Coding Agents (2 Bundled Skills)

Install both bundled, self-contained skills once:

```bash
# Global (Antigravity)
mkdir -p ~/.gemini/config/skills
cp -R ./skill/frosted-ui-adherence ~/.gemini/config/skills/frosted-ui-adherence
cp -R ./skill/ui-craft-enforcer ~/.gemini/config/skills/ui-craft-enforcer

# Or workspace-scoped (checked into your project repo)
mkdir -p .agents/skills
cp -R ./skill/frosted-ui-adherence .agents/skills/frosted-ui-adherence
cp -R ./skill/ui-craft-enforcer .agents/skills/ui-craft-enforcer
```

- **`frosted-ui-adherence`** ([`skill/frosted-ui-adherence/SKILL.md`](./skill/frosted-ui-adherence/SKILL.md)) — Implements the Midnight Navy · Frosted Glassmorphism UI system with continuous static linting and optical/symmetry verification.
- **`ui-craft-enforcer`** ([`skill/ui-craft-enforcer/SKILL.md`](./skill/ui-craft-enforcer/SKILL.md)) — Runs the 5-phase live headless-Chrome computed-DOM audit (`audit-ui-dom.mjs --crops --strict`) and `1:1` Retina crop inspection across any website or web app.

Then prompt your agent in any project:
> *"Use `frosted-ui-adherence` and `ui-craft-enforcer` from `https://github.com/wildwoodai/wildwood-design-system` to implement and verify this desktop & mobile interface."*

---

## Deep Documentation
- [Complete Design System Specification (`v2027.3`)](./docs/DESIGN_SYSTEM.md)
- [LLM Design-System Enforcement Heuristics & Anti-Patterns](./docs/DESIGN_ENFORCEMENT_HEURISTICS.md)
- [Advanced CSS, Transparency & Optical Architecture](./docs/OPTICS_AND_CSS_ARCHITECTURE.md)
- [Uniformity, Bilateral Symmetry & Concentric Corner Parity](./docs/UNIFORMITY_AND_SYMMETRY.md)
- [Live Computed-DOM UI Geometry Rules](./skill/ui-craft-enforcer/references/UI_GEOMETRY_RULES.md)
- [LLM & AI Coding Agent Adherence Guide](./docs/LLM_ADHERENCE_GUIDE.md)
- [Example Project Config (`ui-craft.config.example.json`)](./skill/ui-craft-enforcer/examples/ui-craft.config.example.json)
- [Machine-Readable Design Tokens JSON](./tokens/tokens.json)

## License
[MIT](./LICENSE) — free to use, modify, and ship in personal, commercial, and open-source projects.
