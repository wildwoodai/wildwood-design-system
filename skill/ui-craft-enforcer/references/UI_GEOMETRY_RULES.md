# UI Geometry, Symmetry & Brand Conformance Rules (`ui-craft-enforcer`)

Every rule below is verified at runtime against **live browser computed styles and glyph bounding boxes** via [`scripts/audit-ui-dom.mjs`](../scripts/audit-ui-dom.mjs).

---

## 1. Zero Unexpected Square Corners (`NO_SQUARE_BOXES` & `OFF_SCALE_RADIUS`)
Rounded design systems break visually the moment a single inset header, card, input, drawer, or calendar cell renders with sharp `0px` corners or an arbitrary off-scale radius.

- **Default Architectural Radius Ladder (configurable via `--radii`):** `14px` (outer shells, modals, drawers) → `10px` (content sheets, cards, figures, preview shells) → `8px` (buttons, inputs, segmented controls, toolbars) → `7px` (calendar day cells, compact chips) → `5px` (micro thumbnails). Inner border-subtraction (`9px = 10 - 1`, `13px = 14 - 1`) is permitted for flush-clipped child edges.
- **Capsule Family:** Full stadium radius (`>= min(width, height) / 2`, e.g. `9999px`) for status pills, badges, eyebrows, floating docks, and segmented pill tracks.
- **Classic Failure Caught:** A legacy CSS rule applies `padding: 16px` to a rounded wrapper while a newer rule paints a dark header bar inside it with no `border-radius`. Because the padding creates a moat between the child and the parent's `overflow: clip` edge, the dark header renders with **sharp 90° square corners**.
  - **Fix:** Reset `padding: 0` on the `overflow: clip` rounded container so the header flushes cleanly to the rounded outer border (`border-radius: 10px 10px 0 0; margin: 0`), **or** give the inset bar its exact concentric inner radius (`8px` inside a padded `10px` card).

## 2. Crisp Single-Line Centered Pills & Zero Wasted Bubble Space
Rules: `PILL_WRAPPED_MULTILINE`, `BUBBLE_ASYMMETRIC_WASTED_SPACE`, `STRETCHED_PILL_WASTED_SPACE`.

- **NEVER** allow a flex container to compress a status pill until its text wraps onto 2+ left-aligned lines with a large pocket of dead empty space on the right.
- **NEVER** let a badge or eyebrow inherit `align-items: stretch` inside a flex column and stretch to `100%` width with empty trailing space.
- **ALWAYS** apply:
  ```css
  .status-pill,
  .badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    white-space: nowrap;
    flex-shrink: 0;
    width: fit-content;
    max-width: 100%;
    align-self: flex-start;
    border-radius: 9999px;
  }
  ```
- **Mathematical Check:** Measures real text glyph boxes via `Range.getClientRects()`, verifies line count and compares `leftGap` vs `rightGap` inside every bubble (`|leftGap - rightGap| <= 8px`).

## 3. Concentric Corner Parity (`CONCENTRIC_CORNER_PARITY`)
- Capsule bars (`9999px` nav tracks, floating docks, preset bars, wizard tracks) MUST wrap capsule buttons (`9999px`), never rectangular `8px` buttons.
- Nested architectural surfaces MUST satisfy $R_{\text{inner}} \le R_{\text{outer}}$ (never a `14px` or `12px` box inside a `10px` card).

## 4. Bilateral Horizontal Padding Symmetry & Mathematical Centering
Rules: `ASYMMETRIC_HORIZONTAL_PADDING`, `OFF_CENTER_ELEMENT`.

- `|paddingLeft - paddingRight| <= 2.5px` on cards, sheets, buttons, badges, pills, headers, modals, and docks.
- Centered headers, pill tracks, and closing banners must sit dead-center inside their parent (`|leftSpace - rightSpace| <= 8px`).

## 5. Equal Row Heights & Sibling Control Uniformity
Rules: `UNEVEN_ROW_OR_SPLIT_HEIGHT`, `SIBLING_BUTTON_HEIGHT_MISMATCH`.

- Side-by-side desktop split columns and multi-column card grids must stretch to equal row height (`maxHeight - minHeight <= 5px` per row at `>= 960px`).
- Sibling buttons in the same horizontal toolbar or CTA row must match rendered height (`<= 2px` delta).

## 6. Zero Dead Space & Zero Orphan Header Wraps
Rules: `HOLLOW_UPPER_RIGHT_HEADER`, `EXCESSIVE_INTERNAL_CARD_VOID`, `COMPACT_BAR_ORPHAN_WRAP`.

- **No hollow upper-right corners:** On desktop (`>= 960px`), section headers should either be mathematically centered or paired in a balanced 2-column split header rather than stopping short on the left with an empty right half.
- **No giant internal card voids:** Stretched cards/panels should distribute content cleanly (`flex: 1` lists, balanced summary rows, microcopy tucked snugly under CTAs) without leaving `> 78px` blank vertical pockets.
- **No single-word orphan wraps:** Compact dark preview bars and card header bars must not drop a tiny final word onto line 2 (last line `< 36%` of first line width).

## 7. Brand Colors, Paper-Thin Borders, Overflow & Mobile Layout Architecture
Rules: `FORBIDDEN_BRAND_COLOR`, `THICK_BORDER_VIOLATION`, `DOCUMENT_HORIZONTAL_OVERFLOW`, `ELEMENT_CLIPPED_OVERFLOW`, `MOBILE_BOTTOM_NAV_NOT_FIXED`, `MOBILE_CHROME_WIDTH_CRUSH`, `MOBILE_ACTIVE_TAB_OFFSCREEN`, `MOBILE_CRUSHED_SVG_ICON`, `MOBILE_INPUT_ZOOM_FLOOR`, `MOBILE_ORPHAN_KPI_CELL`, `MOBILE_TOUCH_TARGET_TOO_SMALL`, `MOBILE_HERO_BELOW_FOLD`.

- **Forbidden Colors (`--forbidden-colors`):** Flags any visible element whose live computed `backgroundColor` or `color` matches a banned legacy/off-brand hex (within `±2` RGB channel tolerance).
- **Borders (`--max-border`, default `2px`):** Flags heavy borders/bevels exceeding `2px` (while allowing an optional `4px` `border-left` accent rail on open `<details>` accordions or configured selectors).
- **Overflow:** Strictly `scrollWidth <= innerWidth` across `1440px`, `900px`, and `390px`, and zero unintended horizontal clipping on non-scrollable pill bars and nav tracks.
- **Mobile Architecture (`<= 480px` / `<= 768px` — see `docs/MOBILE_DESIGN_AND_HEURISTICS.md`):**
  1. **Fixed Bottom Nav (`MOBILE_BOTTOM_NAV_NOT_FIXED`):** Bottom navigation bars must remain `position: fixed` within the viewport bottom (`rect.bottom <= vh + 4`) — never trapped inside `overflow: clip` shells or overridden to `position: relative`.
  2. **Edge-to-Edge Width (`MOBILE_CHROME_WIDTH_CRUSH`):** `<main>` usable inner content width must be at least `76%` of phone viewport width (collapse desktop outer stage/moat bezels at `<= 768px`).
  3. **Active Tab Visibility (`MOBILE_ACTIVE_TAB_OFFSCREEN`):** In horizontally scrollable subnav/tab tracks (`overflow-x: auto`), the active tab must sit inside the track's visible bounds on load (auto-center via `track.scrollLeft`).
  4. **Anti-Crush Icons (`MOBILE_CRUSHED_SVG_ICON`):** Visible `<svg>` icons inside flex containers must never shrink below `10px` on either axis (`svg { flex-shrink: 0; }`).
  5. **iOS Anti-Zoom Floor (`MOBILE_INPUT_ZOOM_FLOOR`):** Visible `<input>`, `<select>`, and `<textarea>` elements on mobile must use `font-size >= 16px` (`15.5px` computed floor).
  6. **Zero KPI Orphans (`MOBILE_ORPHAN_KPI_CELL`):** In 2-column mobile KPI grids with an odd item count, the final KPI card must span full width (`grid-column: 1 / -1`).
  7. **Touch Floor (`MOBILE_TOUCH_TARGET_TOO_SMALL`):** Buttons, subnav tabs, segmented buttons, drawer nav links, and bottom-nav items must be `>= 42px` (`44px` target) tall.
