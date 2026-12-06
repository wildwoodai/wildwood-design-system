# LLM & AI Coding Agent Adherence Guide

AI coding assistants routinely drift from design guidance when given only static screenshots or vague prose. This repository solves LLM adherence with a **5-part closed loop**:

1. **Executable Source of Truth (`src/` + `tokens/tokens.json` + working HTML demos + [`docs/DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) + [`docs/MOBILE_DESIGN_AND_HEURISTICS.md`](./MOBILE_DESIGN_AND_HEURISTICS.md)):** Instead of guessing how frosted glass, specular rims, monochrome refraction, or mobile chrome collapse should be coded from a picture, the agent reads exact working CSS, JS, and token JSON.
2. **Pre-Flight Geometry, Symmetry & Anti-Pattern Declaration ([`docs/DESIGN_ENFORCEMENT_HEURISTICS.md`](./DESIGN_ENFORCEMENT_HEURISTICS.md) & [`docs/UNIFORMITY_AND_SYMMETRY.md`](./UNIFORMITY_AND_SYMMETRY.md)):** Before editing any UI component, the agent declares the exact corner family (`Architectural 14→10→8→7→5` vs `Capsule 9999px`), equal grid tracks (`repeat(N, minmax(0, 1fr))`), bilateral padding, and sibling control heights.
3. **Incremental Static Conformance Linter (`bin/audit-design-system.mjs --strict`):** Run after *every* component edit (not just at the end!) to catch legacy hexes, pastel/neon regressions, thick glass bevels, RGB chromatic aberration, `overflow: hidden` on shells, boxy docks around capsule pills, off-scale radii, asymmetric horizontal padding, unequal grid tracks, hardcoded dock pixel offsets, inline `minHeight` overrides, and missing reduced-transparency/motion fallbacks.
4. **Live Headless-Chrome Computed-DOM Auditor (`bin/audit-ui-dom.mjs --crops --strict`):** Runs real Chromium over CDP across Desktop (`1440×900`), Narrow (`900×900`), and Mobile (`390×844`) plus interactive tabs and menus to catch runtime layout collisions static CSS linters miss (square inset headers, flex-crushed multi-line pills, stretched mobile badges, uneven card rows, hollow headers, dead card voids, and clipped tracks).
5. **`2×` Retina `1:1` Zoomed Crop Inspection:** Visually inspect the violation and spotlight crops written by `bin/audit-ui-dom.mjs --crops` alongside the 12-point optics & symmetry checklist before reporting done.

## Installing Both Bundled AI Agent Skills

Install both skills once (globally for Antigravity or project-scoped in `.agents/skills/`):

```bash
# Global install (Antigravity)
mkdir -p ~/.gemini/config/skills
cp -R ./skill/frosted-ui-adherence ~/.gemini/config/skills/frosted-ui-adherence
cp -R ./skill/ui-craft-enforcer ~/.gemini/config/skills/ui-craft-enforcer

# Or workspace-scoped (checked into your project repo)
mkdir -p .agents/skills
cp -R ./skill/frosted-ui-adherence .agents/skills/frosted-ui-adherence
cp -R ./skill/ui-craft-enforcer .agents/skills/ui-craft-enforcer
```

### When to Use Each Skill
- **`frosted-ui-adherence`**: When implementing or updating desktop or mobile interfaces using **Wildwood Design System** (`https://github.com/wildwoodai/wildwood-design-system`), optional Figma layout references, optical refraction, and static linting.
- **`ui-craft-enforcer`**: When auditing ANY web page, component, or stylesheet (Wildwood Design System or any custom design system via `ui-craft.config.json`) in live headless Chrome for zero square corners, crisp single-line pills, bilateral symmetry, equal row heights, mobile ergonomics, and zero dead space.

Example prompt in any project:
> *"Use `frosted-ui-adherence` and `ui-craft-enforcer` from `https://github.com/wildwoodai/wildwood-design-system` to build and verify our new desktop & mobile settings dashboard."*
