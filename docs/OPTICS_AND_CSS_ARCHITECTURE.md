# Advanced CSS, Transparency & Optical Architecture

> **Why this technical manual exists:** Visual design tools like Figma are great for layout hierarchy, but **they cannot natively represent real browser optical pipelines** — including `mask-composite: exclude` hairline specular rims, mathematical Convex Squircle SVG `<feDisplacementMap>` refraction, chained `backdrop-filter` passes, `overflow: clip` compositing around `position: sticky`, or `@media (prefers-reduced-transparency: reduce)` solid fallbacks. Every implementation using this design system MUST follow these exact browser mechanisms.

---

## 1. Three-Layer Material Separation (`translucency = wayfinding`)

The #1 mistake in glassmorphic apps is putting translucent cards on top of translucent backgrounds behind text and photography (**glass-on-glass fatigue**). Our architecture splits the viewport into three strict layers:

```text
Layer 1 (Bottom) : Midnight Navy Stage (#051122 -> #091d38 -> #040d1b + deep navy radial orbs)
Layer 2 (Frame)  : Frosted Alabaster Chrome (rgba(247,250,254,0.80->0.68) + blur(28px) saturate(140%))
                   Used EXCLUSIVELY for wayfinding: outer shell, sidebar, sticky header, floating dock, pill tracks.
Layer 3 (Content): Crisp Solid #ffffff Content Pane (100% opaque, 1px solid #e2eaf3, zero blur behind photos/text)
```

**Why it works:** The eye immediately feels atmospheric depth around the perimeter and navigation chrome, while reading speed, photography color accuracy, and WCAG AAA text contrast (`16.8:1` for `#08182e` on `#ffffff`) remain uncompromised.

---

## 2. Paper-Thin `1px` Diagonal Specular Rims (`mask-composite: exclude`)

Traditional CSS `border: 1px solid rgba(255,255,255,0.6)` looks flat and uniform around all four edges, while thick borders (`3px–4px`) or layered inset shadows create a fake "double picture-frame bevel."

Instead, we simulate directional light grazing a thin sheet of cut architectural glass using a **masked gradient pseudo-element** (`::before` or `::after`):

```css
.mf-shell::after {
  content: "";
  position: absolute;
  inset: -1px;
  padding: 1px;                 /* Exact 1px light-catching edge — NEVER > 2px! */
  border-radius: inherit;       /* Automatically inherits parent's exact concentric radius */
  pointer-events: none;
  z-index: 6;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.76) 0%,   /* Top-left key light */
    rgba(255, 255, 255, 0.14) 42%,  /* Mid-edge falloff */
    rgba(255, 255, 255, 0.42) 100%  /* Bottom-right bounce light */
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}
```

**How it works:** Two solid masks (the inner `content-box` and the outer `border-box`) are XOR-excluded, leaving **only the exact `1px` perimeter strip** filled with the `135deg` specular gradient. Because `border-radius: inherit` is set, the highlight hugs `14px` shells, `8px` buttons, and `9999px` floating docks identically without an inner crease.

---

## 3. Low Monochrome Convex Squircle Refraction (`src/convex-squircle-refract.js`)

Heavy "Liquid Glass" effects often look distracting in productivity software for two reasons:
1. Circular arc bevel profiles create a sharp interior crease where curvature suddenly hits flat glass.
2. Splitting Red/Green/Blue channels with `<feColorMatrix>` introduces **color-changing rainbow chromatic aberration** that makes text look blurry or cheap.

Our optical engine (`src/convex-squircle-refract.js`) solves both using two research-backed techniques:

### A. `kube.io` Convex Squircle Surface Height Profile
Instead of a circular arc, we define the virtual glass thickness across the outer edge band $u \in [0, 1]$ using the **Convex Squircle**:

$$y(u) = \left(1 - (1 - u)^4\right)^{1/4}$$

Its derivative tapers smoothly to $0$ as $u \to 1$, meaning **refraction vanishes seamlessly into the flat frosted interior** with zero hard edge seam. We compute the surface normal from a rounded-box Signed Distance Field (SDF), apply **Snell's Law** ($n = 1.50$), and encode $(dx, dy)$ into the `R` and `G` channels of a cached offscreen PNG (`128` = zero displacement).

### B. `nikdelvin/liquid-glass` Chained Monochrome Backdrop Pipeline
We apply a **single monochrome `<feDisplacementMap>`** capped strictly at **`6px–8px`** (`scale <= 0.14` in `objectBoundingBox` units) sandwiched between a gentle `2px` pre-blur and the silky frosted post-blur:

```css
backdrop-filter: blur(2px) url(#mf-soft-ref-1) blur(20px) saturate(140%) brightness(1.02);
```

- **Pre-blur (`2px`):** Softens hard high-frequency pixel edges behind the glass before displacement so refraction never aliases into jagged stair-steps.
- **Monochrome `url(#filter)` (`6–8px`):** Subtly bends edges right at the rim with **ZERO RGB chromatic aberration**.
- **Post-blur (`16–28px`) + `saturate(140%)`:** Diffuses everything into calm, milky satin frost.
- **Graceful Cross-Browser Fallback:** Safari and Firefox ignore SVG `url()` inside `backdrop-filter` cleanly and fall back to `-webkit-backdrop-filter: blur(20px) saturate(140%)` ("Pure Frost"), which is visually 95% identical by design.

---

## 4. Milky Frosted Legibility Cushion (Over Scrolled Photography)

Translucent pills look crisp over white backgrounds, then instantly become unreadable when scrolled over dark photography or rich midnight gradients if alpha opacity is too low (`0.20–0.40`).

We enforce strict **minimum milky frosted backing floors** for light chrome over arbitrary backgrounds:
- **Segmented Pill Tracks (`.mf-pill-track`):** `linear-gradient(180deg, rgba(255,255,255,0.74), rgba(242,247,253,0.64))`
- **Active Pill Thumb (`.mf-pill-item[data-active="true"]`):** `linear-gradient(180deg, rgba(255,255,255,0.97), rgba(247,250,254,0.92))`
- **Floating Capsule Dock (`.mf-floating-dock`):** `linear-gradient(180deg, rgba(255,255,255,0.84), rgba(242,247,253,0.74))`

This guarantees `#08182e` text stays effortlessly readable at **> 9:1 contrast** even directly over pitch-black cinema stills.

---

## 5. Preventing Pointed Corners & Broken Sticky Rails (`overflow: clip`)

A notorious browser bug occurs when an outer rounded app shell uses `overflow: hidden`:
1. `overflow: hidden` creates a scroll container that **breaks `position: sticky`** on child sidebars and headers.
2. Removing `overflow: hidden` without clipping lets the child sticky header paint square corners over the parent's `14px` rounded border — causing **pointed upper-left / upper-right corners** at responsive widths (`<= 1024px`) where the sidebar hides.

**Exact Fix (Mandatory):**
1. Always set **`overflow: clip`** on `.mf-shell` (clips painted corners cleanly WITHOUT creating a scroll container, so `position: sticky` keeps working!).
2. On viewports `<= 1024px` where `.mf-sidebar` collapses, explicitly set `border-radius: 13px 13px 0 0` (`14px` shell minus `1px` border) on `.mf-topbar` so composited backdrop layers never bleed sharp pixels past the top corners.
3. **Avoid Trapping `position: fixed` Descendants:** In CSS, placing `backdrop-filter` directly on a shell wrapper creates a containing block that traps nested `position: fixed` modals or floating docks inside the shell instead of the viewport. When fixed overlays live inside your app shell (e.g., React/Next.js layouts), move `backdrop-filter` and the frosted fill onto `.mf-shell::before { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; }` and keep direct children at `z-index: 1`.

---

## 6. Mandatory Accessibility Fallbacks

Every stylesheet using `backdrop-filter` MUST ship both:
1. **`@media (prefers-reduced-transparency: reduce)`:** Disables `backdrop-filter: none`, disables JS SVG displacement filters (`convex-squircle-refract.js` listens automatically via `matchMedia`), and swaps frosted fills to crisp solid `#f7fafe` / `#ffffff` (or `#091d38` dark rail) with `1px solid #cbd5e1` borders.
2. **`@media (prefers-reduced-motion: reduce)`:** Disables all hover lifts (`transform: none`) and transitions (`transition: none`).
