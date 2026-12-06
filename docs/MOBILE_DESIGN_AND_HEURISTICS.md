# Wildwood Design System — Mobile Layout Architecture & Heuristics (`v2027.4`)

> **Why mobile needs its own architectural laws:** A desktop frosted workspace that looks serene at `1440×900` breaks catastrophically at `390×844` if you merely shrink columns. Stacked outer bezels crush content into unreadable 240px slivers, `overflow: clip` shells trap `position: fixed` bottom bars into document flow, horizontal tab bars hide the active tab offscreen, flex rows crush SVG icons into 3px dots, and `14px` inputs trigger jarring iOS Safari zoom.
>
> Every law and heuristic below was derived directly from real multi-route `390×844` mobile production audits and is **mechanically enforced** by `bin/audit-design-system.mjs` (static linter) and `bin/audit-ui-dom.mjs` (live headless-Chrome computed-DOM auditor).

---

## The 8 Wildwood Mobile Design Laws (`<= 768px`)

### Mobile Law 1 · Edge-to-Edge Chrome Collapse (Zero Triple-Bezel Crush)
On desktop (`>= 960px`), the signature Wildwood three-layer stack frames a `14px` Frosted Alabaster shell inside `20px` of Midnight Navy stage, with a `16px` moat around the `10px` solid `#ffffff` content pane.

On phones (`<= 768px`), keeping all four padding layers (`12px` stage + `12px` moat + `16px` pane + `16px` card) consumes **`84–112px` of horizontal space** out of `390px` — leaving as little as `238px` inside nested toolbars.

**Mandatory Collapse Rule (`<= 768px`):**
- Collapse app-shell outer stage padding to **`0px`** and app-shell `border-radius` to **`0px`** (`border: none; box-shadow: none; overflow: visible;`). *(Standalone cards such as `/login` or onboarding wizards keep their `12px` Midnight Navy stage frame and `14px` rounded card.)*
- Preserve **Frosted Alabaster wayfinding glass** on the **sticky `56px` mobile header**, **fixed bottom tab bar**, and **slide-out navigation drawer**.
- Give `<main>` full-bleed solid `#ffffff` with symmetrical **`16px` horizontal padding** (`358px` usable width on a `390px` phone — **91.8%** viewport efficiency) and **`calc(88px + env(safe-area-inset-bottom))`** bottom clearance.
- Keep inner cards architectural at **`10px` radius**, **`1px solid #e2eaf3`**, and **`14px–16px` symmetrical padding**. Never wrap a calendar or toolbar inside a double-boxed card on phones — flatten outer wrapper cards so toolbars span the full `358px`.
- On **tablets / narrow viewports (`769px–959px`)** where the desktop sidebar collapses inside the rounded `14px` shell, give the sticky top header concentric **`10px` radius** (`border-radius: 10px; border: 1px solid rgba(15, 36, 66, 0.10);`) matching the content pane below it — NEVER leave inset `0px` bottom corners floating above a moat gap.

### Mobile Law 2 · Fixed Thumb-Zone Navigation & DOM Containment
- Bottom tab bars (`.mf-bottom-nav`) and slide-out drawers (`<dialog class="mf-mobile-drawer">`) MUST be mounted **outside** `.mf-shell` (as siblings inside `.mf-stage`), NEVER as children inside an `overflow: clip` or `backdrop-filter` shell.
- **Never** write blanket child rules like `.shell > * { position: relative; }` without excluding fixed navigation bars and dialogs — doing so silently strips `position: fixed` and drops the bottom tab bar thousands of pixels offscreen at the end of the document.
- Style `.mf-bottom-nav` as a full-width `position: fixed; bottom: 0; left: 0; right: 0; z-index: 45;` Frosted Alabaster bar (`rgba(247,250,254,0.94) → rgba(232,240,249,0.92)`, `backdrop-filter: blur(22px) saturate(140%)`), `padding: 6px 8px calc(6px + env(safe-area-inset-bottom))`, with `>= 48px` vertical tap cells and an unambiguous Royal Navy active tint (`rgba(31,86,152,0.12)`).

### Mobile Law 3 · Touch Ergonomics (`>= 44px`) & iOS Anti-Zoom Floor (`16px`)
- **Minimum Touch Target:** Every interactive control on phones (`<= 768px`) — primary/secondary/ghost buttons, icon menu buttons, drawer nav links, subnav tabs, segmented control buttons, filter chips, and calendar `+` / event chips — MUST be **`>= 44px` tall** (`42px` hard runtime floor).
- **iOS Safari Anti-Zoom Floor:** Every `<input>`, `<select>`, and `<textarea>` at `<= 768px` MUST render at **`font-size: 16px`**. Any form field under `16px` forces iOS Safari to pinch-zoom the viewport on focus, breaking horizontal scroll alignment.

### Mobile Law 4 · Universal Anti-Crush Icon Guard (`flex-shrink: 0`)
Inside narrow mobile flex containers (card headers, trust notices, inline alerts, buttons, drawers), flex layout steals width from `<svg>` icons first, crushing `18×18px` icons into unreadable `3–7px` dots.
- Always apply **`svg { flex-shrink: 0; }`** globally across workspace content, mobile headers, drawers, and bottom bars.
- Pair icons beside multi-line copy using **`align-items: flex-start`** on the row and `margin-top: 2px` on the icon, with `min-width: 0` on the text column so text wraps cleanly without pushing the icon or overflowing the card.

### Mobile Law 5 · Auto-Centered Snap-Scroll Subnavs with Dynamic Edge Fade
Horizontal sub-navigation bars (`.subnav-tabs`, `.mf-subnav-scroll`, `.segmented`) frequently clip the active tab offscreen on phones (e.g., tab #7 sits at `x=822px` on a `390px` viewport).
- **Auto-Center Active Tab on Load:** On route navigation, horizontally center any active tab (`[data-active="true"]`, `[aria-current="page"]`, `[aria-selected="true"]`) by writing **`track.scrollLeft = Math.max(0, Math.min(targetLeft, track.scrollWidth - track.clientWidth))`** directly. Never use `element.scrollIntoView()` for horizontal tabs, because it can cause unexpected vertical page jumps.
- **Dynamic Overflow Edge-Fade:** Measure `scrollWidth > clientWidth + 4` and toggle `data-overflow-start="true"` / `data-overflow-end="true"` on mount, scroll, and resize. Apply `mask-image` edge fades **only** on edges that actually have hidden content offscreen — never fade out the last tab when no overflow exists.
- Always set `background: transparent` explicitly on tab buttons so `<button class="subnav-tab">` matches `<a class="subnav-tab">` identically across browsers.

### Mobile Law 6 · Compact 2×2 KPI Grids + Odd-Last Full-Span Rule
- Stacking 4 KPI cards into a 4-row vertical tower pushes primary workspace content far below the fold; conversely, placing 3 KPI cards in a 2-column grid leaves an ugly half-width orphan card.
- **Canonical Mobile KPI Grid (`<= 768px`):**
  ```css
  .mf-kpi-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .mf-kpi-grid > :last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
  ```
- Tighten mobile KPI padding to `12px 14px` and value font-size to `1.25rem` (`20px`) so 4 KPIs occupy a crisp compact 2×2 block above the fold, and 3 KPIs form a balanced 2-over-1 block with zero half-width orphans.

### Mobile Law 7 · Symmetric Mobile Action Bars & Full-Width Toolbars
- Flex-wrapped button bars on mobile produce ragged `2 + 1` or `2 + 3` staircases with mismatched button widths.
- **Canonical Mobile Action Grid (`<= 768px`):**
  ```css
  .mf-action-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: 100%;
    gap: 8px;
  }
  /* Odd count with primary first (e.g., 5 buttons): Primary spans full width on row 1 */
  .mf-action-grid > .mf-btn-primary:first-child:nth-last-child(odd) {
    grid-column: 1 / -1;
  }
  /* Odd count otherwise (e.g., 1 or 3 buttons): Last button spans full width cleanly */
  .mf-action-grid:not(:has(> .mf-btn-primary:first-child)) > :last-child:nth-child(odd),
  .mf-action-grid > .mf-btn-primary:only-child {
    grid-column: 1 / -1;
  }
  ```
- Stack filter toolbars vertically at `100%` width (`min-width: 0`), never letting an inline `min-width: 200px` select sit awkwardly beside a full-width search bar.
- Wrap inline notification/CTA banners (`flex-wrap: wrap`) with a full-width action button below the message so explanatory text never crushes into a 140px narrow column.

### Mobile Law 8 · Opaque-Frosted Drawers & Scannable Mobile Calendars
- **Slide-Out Drawers (`.mf-mobile-drawer`):**
  - Use **`rgba(247, 250, 254, 0.985)`** (Frosted Light) or **`rgba(10, 27, 54, 0.98)`** (Midnight Navy) over a dimmed blurred backdrop (`rgba(5, 17, 34, 0.56)` + `blur(6px)`) so underlying page text **never** bleeds through behind nav items.
  - Round the trailing edge with **`border-radius: 0 14px 14px 0`**, make every nav item `>= 44px` tall, give `<select>` workspace switchers `height: 44px; font-size: 16px; padding-right: 40px;` (zero chevron collision), and dismiss on backdrop tap.
- **7-Column Month Calendars on Phones:**
  - Never render truncated 1-letter event text chips inside 44px-wide phone day cells. Switch to centered day numerals + semantic colored event dots (`6px` circles) inside `min-height: 52px` tap-to-inspect cells, and abbreviate `Previous Month / Today / Next Month` to a single symmetric 3-column row (`← Prev | Today | Next →`).

---

## Paired `DO / NEVER` Mobile Anti-Pattern Table

| Mobile Failure Mode | NEVER Write | ALWAYS Write Instead |
|---|---|---|
| **Triple-Bezel Width Crush** | Keeping `12px` stage + `12px` moat + `16px` pane + `16px` card on `390px` phones (`238px` usable width) | Edge-to-edge mobile chrome collapse (`0px` stage/shell padding, `16px` content horizontal pad → `358px` usable width) |
| **Fixed Bottom Nav Trapped in Flow** | Mounting `<nav class="bottom-nav">` inside `.shell` with `.shell > * { position: relative; }` | Mount bottom nav outside `.shell` with `position: fixed; bottom: 0; left: 0; right: 0; z-index: 45;` + safe-area inset |
| **Active Tab Clipped Offscreen** | Leaving `.subnav-tabs` at `scrollLeft = 0` when active tab #7 is at `x=822px` | Auto-center active tab via `track.scrollLeft` on mount/route change + dynamic `[data-overflow-start/end]` edge fades |
| **Crushed 3–7px SVG Icons** | Placing `<svg>` inside flex alert/card header without `flex-shrink: 0` | Apply `svg { flex-shrink: 0; }` universally + `align-items: flex-start` beside multi-line copy |
| **31px Drawer Links & Select Overlap** | Reusing desktop `31px` sidebar `.nav-link` height and `36px` select inside `.mobile-drawer` | Explicit `min-height: 44px` on drawer links, `height: 44px; font-size: 16px; padding-right: 40px;` on drawer selects |
| **Translucent Drawer Text Bleed** | `background: rgba(247, 250, 254, 0.78)` on mobile slide-out drawer | Near-opaque frosted surface (`0.985` light / `0.98` navy) + `rgba(5, 17, 34, 0.56)` blurred backdrop |
| **4-Row KPI Wall or Half-Width Orphan** | `grid-template-columns: 1fr` on 4 KPIs or plain `repeat(2, 1fr)` on 3 KPIs | `repeat(2, minmax(0, 1fr))` + `> :last-child:nth-child(odd) { grid-column: 1 / -1; }` |
| **Ragged Button Staircase** | Flex-wrap page header action bar producing 2+1 or 2+3 staggered rows | Symmetric 2-column `.mf-action-grid` with full-width primary/odd span |
| **iOS Safari Focus Zoom** | Leaving `font-size: 13px` or `14px` on mobile `<input>` / `<select>` / `<textarea>` | Enforce `font-size: 16px` on all form controls inside `@media (max-width: 768px)` |
| **Squished Banner Copy Beside CTA** | `flex-wrap: nowrap` inline alert leaving 140px 7-line text next to a button | `flex-wrap: wrap` + full-width CTA button on mobile (`width: 100%`) |

---

## Automated Mobile Heuristics (Static + Live Runtime)

Every rule above is verified automatically by the Wildwood Design System enforcement suite:

### Static Linter (`bin/audit-design-system.mjs`)
- `MOBILE_FIXED_NAV_OVERRIDDEN` — flags fixed bottom nav overridden to `position: relative` / `static` or shell child rules missing `:not(.bottom-nav)` exclusion.
- `MOBILE_INPUT_FONT_BELOW_16PX` — flags `@media (max-width: 768px)` form input/select/textarea rules setting `font-size < 16px`.
- `MOBILE_DRAWER_ROW_TOO_SHORT` — flags `.mobile-drawer` link/button rules setting `height` or `min-height < 42px`.

### Live Headless-Chrome Computed-DOM Auditor (`bin/audit-ui-dom.mjs`)
- `MOBILE_BOTTOM_NAV_NOT_FIXED` — verifies fixed positioning and viewport bottom visibility of mobile bottom nav bars at `390×844`.
- `MOBILE_CHROME_WIDTH_CRUSH` — verifies `<main>` inner content width is `>= 76%` of phone viewport width (`390px`).
- `MOBILE_ACTIVE_TAB_OFFSCREEN` — verifies the active tab inside any horizontally scrollable tab/subnav bar is visible inside the track bounds.
- `MOBILE_CRUSHED_SVG_ICON` — detects `<svg>` icons squished below `10px` on either axis inside visible flex rows.
- `MOBILE_INPUT_ZOOM_FLOOR` — detects visible mobile `<input>` / `<select>` / `<textarea>` elements with computed `font-size < 15.5px`.
- `MOBILE_ORPHAN_KPI_CELL` — detects 2-column mobile KPI grids leaving an odd last card stranded at half width.
- `MOBILE_TOUCH_TARGET_TOO_SMALL` — enforces `>= 42px` (`44px` target) height across buttons, tabs, segmented items, drawer links, and bottom nav items.
- `DOCUMENT_HORIZONTAL_OVERFLOW` — enforces strictly `0px` horizontal document overflow at `390×844`.
