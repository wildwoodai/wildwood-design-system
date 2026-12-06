# Wildwood Design System — Canonical Specification (`v2027.4`)

> **Canonical Open-Source UI System (MIT):** **Wildwood Design System** (`v2027.4` · Signature Theme: **Midnight Navy · Frosted Glassmorphism**)
> **Machine-Readable Tokens:** [`tokens/tokens.json`](../tokens/tokens.json)
> **Canonical CSS & Optical Engine:** [`src/midnight-frosted.css`](../src/midnight-frosted.css) · [`src/convex-squircle-refract.js`](../src/convex-squircle-refract.js)
> **Mobile Layout Architecture & Heuristics:** [`docs/MOBILE_DESIGN_AND_HEURISTICS.md`](./MOBILE_DESIGN_AND_HEURISTICS.md)
> **LLM Adherence Heuristics & Anti-Patterns:** [`docs/DESIGN_ENFORCEMENT_HEURISTICS.md`](./DESIGN_ENFORCEMENT_HEURISTICS.md)
> **Automated Static Linter:** [`bin/audit-design-system.mjs`](../bin/audit-design-system.mjs) (`npm run audit:static`)
> **Live Headless-Chrome Computed-DOM Auditor:** [`bin/audit-ui-dom.mjs`](../bin/audit-ui-dom.mjs) (`npm run audit:dom`)
> **Bundled AI Agent Skills:** [`skill/frosted-ui-adherence/`](../skill/frosted-ui-adherence/) · [`skill/ui-craft-enforcer/`](../skill/ui-craft-enforcer/)

---

## 1. Visual Philosophy — The Three-Layer Material Stack (`translucency = wayfinding`)

Midnight Frosted UI fuses **architectural Glassmorphism + crisp Frosted UI** (deliberately calm, paper-thin, and legible for all-day use — never thick or bulbous "Liquid Glass"):

1. **Deep Midnight Navy Outer Stage (Atmospheric Anchor):**
   A rich, nocturnal navy backdrop (`#051122` → `#091d38` → `#040d1b` with subtle deep navy radial orbs `#143b70`, `#0e2c57`, `#1c4c8a`). Never pastel baby blue, never bright electric cyan, never noisy SVG grain.
2. **Frosted Alabaster Wayfinding Chrome (`translucency = wayfinding`):**
   Navigation rails, top workspace bars, floating docks, and segmented toggles use cool alabaster frost (`rgba(247, 250, 254, 0.80)` → `rgba(232, 240, 249, 0.68)`) with `backdrop-filter: blur(24px–32px) saturate(135%–145%)`, a paper-thin `1px` diagonal specular white rim, and subtle **Low Monochrome Refraction** (zero rainbow chromatic aberration). An optional **Midnight Navy Smoked Rail** mode lets applications invert the left sidebar while keeping content pristine.
3. **Crisp Solid `#ffffff` Content Plane (`SOLID CONTENT`):**
   Workspaces, media queues, calendars, tables, invoices, forms, and reading cards sit on **100% solid `#ffffff`** framed cleanly inside the frosted chrome. Photography, charts, and body copy remain completely color-accurate with zero distracting blur behind text or media.

---

## 2. Color Architecture & WCAG AA/AAA Contrast Matrix

All colors below are synchronized with [`tokens/tokens.json`](../tokens/tokens.json) and [`src/midnight-frosted.css`](../src/midnight-frosted.css).

### Core Canvas, Chrome & CTA Swatches

| Role | CSS Variable / Token | Hex / RGBA Value | Contrast / Purpose |
|---|---|---|---|
| **Midnight Navy 950 (Canvas Base)** | `--mf-navy-950` | `#051122` | Primary outer app stage & smoked dark surfaces |
| **Midnight Navy 850 (Canvas Glow / Rail)** | `--mf-navy-850` | `#091d38` | Ambient radial glow, optional dark sidebar rail |
| **Midnight Navy 800 (Rail Deep)** | `--mf-navy-800` | `#040d1b` | Lower gradient stop on outer viewport backdrop |
| **Royal Navy 500 (Primary CTA Top)** | `--mf-royal-500` | `#1f5698` | **7.4:1 (AAA)** with `#ffffff` — Primary frosted glass CTA top stop |
| **Royal Navy 600 (Primary CTA Bottom)** | `--mf-royal-600` | `#153d72` | **10.7:1 (AAA)** with `#ffffff` — Primary frosted glass CTA bottom stop |
| **Royal Navy 400 (Primary CTA Hover Top)** | `--mf-royal-400` | `#2664ae` | **6.0:1 (AA+)** with `#ffffff` — Crisp vibrant hover lift |
| **Royal Navy 550 (Primary CTA Hover Bottom)** | `--mf-royal-550` | `#194886` | Hover lower stop |
| **Alabaster 0 (Solid Content)** | `--mf-surface-solid` | `#ffffff` | 100% solid reading/editing workspace, cards, modals |
| **Alabaster 50 (Frosted Chrome Base)** | `--mf-alabaster-50` | `#f7fafe` | Reduced-transparency solid fallback for frosted chrome |
| **Alabaster 100 (Subtle Surface)** | `--mf-alabaster-100` | `#f1f5fa` | Calendar empty wells, subtle chip bases, accordion open headers |
| **Alabaster 200 (Card Hairline)** | `--mf-border-hairline` | `#e2eaf3` | Crisp `1px` solid card & table dividers |
| **Control Border** | `--mf-border-control` | `#cbd5e1` | Secondary buttons, inputs, select borders |

### Ink & Semantic Status Tokens

| Role | CSS Variable | Value | Contrast on `#ffffff` |
|---|---|---|---|
| **Ink Strong (Headlines & Active Labels)** | `--mf-ink-strong` | `#08182e` | **16.8:1 (AAA)** |
| **Ink Primary (Body & Nav)** | `--mf-ink-primary` | `#1e3148` | **13.1:1 (AAA)** |
| **Ink Secondary (Descriptions)** | `--mf-ink-secondary` | `#3d516b` | **8.0:1 (AAA)** |
| **Ink Muted (Metadata & Dates)** | `--mf-ink-muted` | `#586c85` | **5.2:1 (AA+)** |
| **Inverse Ink (On Navy CTA / Dark Rail)** | `--mf-ink-inverse` | `#ffffff` | **16.8:1 (AAA)** on `#051122` |
| **Success (Published / Paid / Active)** | `--mf-success` | `#047857` (soft `#ecfdf5`) | **5.4:1 (AA+)** |
| **Warning (Needs Review / Pending)** | `--mf-warning` | `#9a3412` (soft `#fffbeb`) | **6.4:1 (AA+)** |
| **Danger (Overdue / Destructive)** | `--mf-danger` | `#b91c1c` (soft `#fef2f2`) | **6.4:1 (AA+)** |

### Permanently Forbidden Palette (`LEGACY_HEX_ZERO` + `NO_PASTEL_OR_NEON_ON_FROSTED`)
The following off-palette hexes are **banned** in strict v2027.3 mode (enforced automatically by `bin/audit-design-system.mjs` and configurable in `bin/audit-ui-dom.mjs`):
- **Banned Off-Brand Indigo / Violet:** `#3730a3`, `#312e81`, `#27227a`, `#4f46e5`, `#eef2ff`, `#c7d2fe`
- **Banned Off-Brand Coral / Orange:** `#f43f5e`, `#e11d48`, `#f97316`
- **Banned Off-Brand Forest / Terracotta / Warm Cream:** `#263f36`, `#c57c58`, `#faf9f6`, `#fbfaf8`, `#141c19`, `#e7e4dc`
- **Banned Pastel Sky Outer Backdrops & Neon Cyan CTAs:** Never use pastel baby blue (`#d8ecfc`, `#eaf4fd`, `#cfe7fc`) as an outer frosted-app backdrop, and never use bright neon cyan (`#0ea5e9`, `#38bdf8`, `#00d4ff`) as primary button gradients — primary CTAs MUST use **Vibrant Royal Navy** (`#1f5698` → `#153d72`).

---

## 3. Frosted Glassmorphism & Low Monochrome Refraction Spec

We deliberately combine **Glassmorphism + Frosted UI** with **Low Monochrome Refraction** — never thick double-beveled "Liquid Glass" and never color-shifting RGB rainbow chromatic aberration.

### Surface Material Table

| Surface Layer | Background Fill | Backdrop Filter | Border / Specular Rim |
|---|---|---|---|
| **Outer Frosted App Shell** | `linear-gradient(155deg, rgba(247,250,254,0.80), rgba(232,240,249,0.68))` | `blur(28px) saturate(140%)` (or Low Refract chain) | `1px solid rgba(255,255,255,0.52)` + outer hairline `0 0 0 1px rgba(5,17,34,0.12)` + `1px` diagonal `::after` white specular rim (`mask-composite: exclude`) |
| **Frosted Sidebar Rail (Light)** | `rgba(247, 250, 254, 0.42)` | Inherited shell frost | Right hairline `1px solid rgba(15, 36, 66, 0.085)` |
| **Smoked Navy Sidebar Rail (Dark)** | `linear-gradient(180deg, rgba(10,27,54,0.86), rgba(6,18,38,0.90))` | `blur(28px) saturate(140%)` | Right hairline `1px solid rgba(255, 255, 255, 0.10)` |
| **Floating Capsule Dock (`9999px`)** | `linear-gradient(180deg, rgba(255,255,255,0.84), rgba(242,247,253,0.74))` | `blur(20px–24px) saturate(140%)` | `1px solid rgba(255,255,255,0.88)` + soft `0 16px 36px -12px rgba(4,13,27,0.34)` |
| **Segmented Pill Track (Light)** | `linear-gradient(180deg, rgba(255,255,255,0.74), rgba(242,247,253,0.64))` | `blur(16px) saturate(135%)` | `1px solid rgba(255,255,255,0.86)` + subtle hairline `rgba(15,36,66,0.08)` |
| **Segmented Active Thumb (Light)** | `linear-gradient(180deg, rgba(255,255,255,0.97), rgba(247,250,254,0.92))` | None (crisp frosted solid) | `1px solid rgba(255,255,255,0.96)` + `0 2px 6px -1px rgba(5,17,34,0.10)` |
| **Vibrant Royal Navy Frosted CTA** | `linear-gradient(180deg, rgba(31,86,152,0.92), rgba(21,61,114,0.96))` | `blur(16px) saturate(135%)` | `1px solid rgba(147,197,253,0.28)` + `inset 0 1px 0 rgba(255,255,255,0.26)` + `1px` diagonal specular rim |
| **Solid Content Pane & Cards** | `#ffffff` (100% opaque) | `none` | `1px solid #e2eaf3` + matte lift `0 1px 2px rgba(5,17,34,0.04), 0 6px 18px -6px rgba(5,17,34,0.06)` |

### Low Monochrome Convex Squircle Refraction
- **Height Profile (`kube.io`):** Convex Squircle $y(u) = (1 - (1 - u)^4)^{1/4}$ — smoothly blends refraction from the outer perimeter into a flat distortion-free interior (zero visible inner crease line).
- **Filter Pipeline (`nikdelvin/liquid-glass`):** Pre-blur `2px` → single monochrome `<feDisplacementMap>` at **`scale = 6` to `8`** (never `> 10`, never multi-channel RGB splitting) → silky post-blur `backdrop-filter: blur(18px–24px) saturate(140%)`.
- **Fallback:** Pure Frost mode (or non-Chromium browsers / `prefers-reduced-transparency: reduce`) degrades gracefully to silky frosted `backdrop-filter` or solid `#f7fafe`.

See [`docs/OPTICS_AND_CSS_ARCHITECTURE.md`](./OPTICS_AND_CSS_ARCHITECTURE.md) for full CSS/SVG recipes.

---

## 4. Law of Concentric Corner Parity

> **Non-Negotiable Geometry Rule:** Whenever an element is nested inside another container, **the outer container MUST belong to the exact same corner shape family as its inner children.** Never wrap capsule (`9999px`) controls inside a boxy rectangular (`12px–14px`) bar, never put rectangular buttons inside a capsule (`9999px`) dock, and never leave `0px` square corners on inset cards, dark headers, banners, or buttons.

### Corner Family Decision Matrix

| Family | Corner Shape | Mathematical Rule | Exact Approved Radii | When to Use |
|---|---|---|---|---|
| **Family A · Architectural Rounded** | Crisp soft rectangles | **$R_{\text{outer}} = R_{\text{inner}} + P$** (outer radius = inner radius + padding inset) | **`14px`** → **`10px`** → **`8px`** → **`7px`** → **`5px`** *(flush-clipped border subtractions `13px` / `9px` allowed)* | Structural shells, sidebars, top toolbars, solid content panes, modals, form inputs, rectangular cards, calendar cells, and standard workspace buttons |
| **Family B · Capsule-in-Capsule** | Full stadium pills | **$R_{\text{outer}} = R_{\text{inner}} = 9999\text{px}$** | **`9999px`** (every nested layer) | Floating bottom/overlay docks, segmented pill switches, buttons living inside floating capsule docks, eyebrows, and status/count badges |

### Exact Concentric Nesting Ladder (Family A)
1. **Outer Frosted App Shell / `<Modal>` Dialog:** `14px` (with `4px`–`16px` chrome inset; `13px` flush inner clip on collapsed mobile topbar)
2. **Solid `#ffffff` Content Pane / Workspace Cards / Banner Hero:** `10px` (`9px` flush inner clip on full-bleed card headers)
3. **Standard Toolbar Buttons, Form Inputs (`text`, `date`, `select`), Active Sidebar Nav Items:** `8px`
4. **Calendar Day Cells & Compact Chips:** `7px`
5. **Micro Thumbnails & Inline Photo Badges:** `5px`

### Critical Clipping Rule (`overflow: clip`)
Always use **`overflow: clip`** (NEVER `overflow: hidden`) on `.mf-shell` / `.frosted-shell` and any ancestor of a `position: sticky` sidebar or header. `overflow: hidden` breaks `position: sticky` AND causes browser compositing bugs that leave pointed top-left corners at narrow widths (`<= 1024px`).

See [`docs/UNIFORMITY_AND_SYMMETRY.md`](./UNIFORMITY_AND_SYMMETRY.md) for all 10 uniformity & bilateral symmetry laws.

---

## 5. Exact Spacing, Margin, Border & Control Height Specifications

| Property / Element | Desktop (`>= 1024px`) | Tablet / Mobile (`<= 768px`) | Rule / Rationale |
|---|---|---|---|
| **Outer Midnight Navy Stage Padding** | `20px` (`12px` compact side-pane) | `12px` | Frames the frosted shell cleanly against the midnight navy stage |
| **Frosted Sidebar Width** | `236px` fixed (sticky `100vh - 40px`) | Collapses to top/drawer nav | Generous breathing room without crowding the solid workspace |
| **Top Workspace Header Padding** | `14px` V × `20px` H | `12px` V × `16px` H | Single clean row: Breadcrumb + Title + 1-line summary on left; actions on right |
| **Frosted Gutter Around Solid Content Pane** | `16px` (or `4px` flush frame) | `12px` | Distinct visual moat separating frosted chrome from solid `#ffffff` content |
| **Solid Content Inner Padding** | `24px` (bottom `88px` when floating dock present) | `16px` (bottom `92px`) | Prevents floating capsule dock from covering the last row of content |
| **Major Section Gap** | `24px` | `20px` | Consistent vertical rhythm between hero, queues, and grids |
| **Card Grid Gap** | `16px` | `12px` | Clean scannable separation across 2–4 equal-track columns |
| **Card Internal Padding** | `14px`–`16px` symmetrical (`left === right`) | `14px` symmetrical | Low text density — 2–4 scannable data points per card |
| **Primary / Secondary Button & Input Height** | **`36px`** compact toolbar / **`40px`** forms | **`44px` minimum** | Uniform sibling alignment (`align-items: center`), zero iOS zoom (`16px` mobile input font floor) |
| **Segmented Pill Track Padding** | `3px` around inner active thumb | `3px` | Tight concentric cushion (`9999px` inside `9999px`) |
| **Floating Capsule Dock Padding & Gap** | `6px` padding · `8px` gap between tracks | `6px` padding · `6px` gap | Concentric `9999px` outer rim hugging inner `9999px` segmented tracks and capsule CTA |
| **Border Width (All Glass & Solid Cards)** | **`1px` ONLY** (max `2px` focus/active) | **`1px` ONLY** | Never use `> 2px` borders or thick double picture-frame bevels on glass chrome |
| **Expandable Accordion Open Accent** | `4px solid #1f5698` left rail only | `4px solid #1f5698` left rail | Strictly permitted on `details[open]` / `.mf-accordion[open]` (`border-left-width: 4px`) |

---

## 6. Typography Scale

| Role | Font Family | Size | Weight | Tracking / Line Height |
|---|---|---|---|---|
| **Display / Hero Title** | `Plus Jakarta Sans` | `28px–36px` | `800` | `-0.03em` / `1.15` |
| **Workspace Page Title (`H1`)** | `Plus Jakarta Sans` | `20px–22px` | `700` | `-0.025em` / `1.2` |
| **Section Heading (`H2`)** | `Plus Jakarta Sans` | `15px–16px` | `700` | `-0.015em` / `1.3` |
| **Card Title (`H3`)** | `Inter` | `13.5px–14px` | `600` | `-0.01em` / `1.35` |
| **Body & Controls** | `Inter` | `13px–14px` desktop (`16px` mobile inputs) | `500`–`600` | `0` / `1.5` |
| **Metadata / Breadcrumb / Micro-Label** | `Inter` | `11px–12px` | `500`–`600` | `+0.06em` uppercase labels only / `1.35` |
| **Editorial Accent (Optional)** | `Newsreader` | `18px–28px` | `500` | `-0.01em` / `1.3` |

---

## 7. Mandatory Accessibility & Automated Verification Gate

Every application stylesheet MUST preserve:
1. **`@media (prefers-reduced-transparency: reduce)`** — disables `backdrop-filter: none`, removes SVG refraction filters, and swaps translucent chrome for crisp solid `#f7fafe` / `#ffffff` (or `#091d38` dark rail) with clear `1px` borders.
2. **`@media (prefers-reduced-motion: reduce)`** — disables transforms (`transform: none`) and transitions (`transition: none`).
3. **Focus Visibility:** Every interactive control shows a clear `0 0 0 3px rgba(31, 86, 152, 0.24)` focus ring.

Before shipping any UI change, pass **both** automated gates:
```bash
# 1. Static source-code linter (12 rule families, Node >= 20)
node ./bin/audit-design-system.mjs --strict <changed-files-or-dirs>

# 2. Live headless-Chrome computed-DOM auditor (16+ runtime rules + 2x 1:1 crops, Node >= 22)
node ./bin/audit-ui-dom.mjs --base "http://localhost:3000" --routes "/" --crops --strict
```
