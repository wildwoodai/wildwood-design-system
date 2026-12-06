#!/usr/bin/env node
/**
 * Wildwood Design System — Automated Design System Linter (v2027.4)
 * Mechanically enforces Midnight Navy · Frosted Glassmorphism + Mobile Layout rules so
 * engineers and LLMs never drift from optics, concentric parity, symmetry, or mobile ergonomics.
 *
 * Usage:
 *   node bin/audit-design-system.mjs                     # Audit default project dirs
 *   node bin/audit-design-system.mjs --strict <path...>  # Strict v2027.4 gate on specific files/dirs
 *   node bin/audit-design-system.mjs --self-test         # Verify every rule catches violations accurately
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

// Permanently banned legacy hexes
const FORBIDDEN_LEGACY_HEXES = [
  '#3730a3', '#312e81', '#27227a', '#4f46e5', '#eef2ff', '#c7d2fe',
  '#f43f5e', '#e11d48', '#f97316',
  '#263f36', '#c57c58', '#faf9f6', '#fbfaf8', '#141c19', '#e7e4dc',
];

// Banned pastel sky outer canvases & neon cyan CTAs on v2027.3 frosted apps (--strict)
const FORBIDDEN_FROSTED_HEXES = [
  '#d8ecfc', '#eaf4fd', '#cfe7fc', '#0ea5e9', '#38bdf8', '#00d4ff',
];

// Canonical v2027.3 border-radius scale (px)
// Note: 13px is permitted strictly as responsive inner-clip subtraction (14px - 1px border)
const STRICT_RADII_PX = new Set([0, 5, 7, 8, 10, 13, 14, 999, 9999]);
const LEGACY_COMPAT_RADII_PX = new Set([0, 2, 3, 4, 5, 6, 7, 8, 10, 12, 13, 14, 16, 18, 20, 24, 999, 9999]);

const SCAN_EXTENSIONS = new Set(['.css', '.scss', '.tsx', '.ts', '.jsx', '.js', '.html']);
const IGNORE_DIRS = new Set(['node_modules', 'dist', 'build', '.next', '.turbo', 'coverage', '.git']);

function collectFiles(targetPath, out = []) {
  if (!fs.existsSync(targetPath)) return out;
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    if (SCAN_EXTENSIONS.has(path.extname(targetPath).toLowerCase())) {
      out.push(targetPath);
    }
    return out;
  }
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(targetPath, entry.name);
    if (entry.isDirectory()) collectFiles(full, out);
    else if (SCAN_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

/**
 * Extract CSS blocks (selector + body + baseIndex) from raw CSS or HTML <style> tags.
 */
function extractCssBlocks(content, ext) {
  let cssChunks = [];
  if (ext === '.css' || ext === '.scss') {
    cssChunks.push({ text: content, offset: 0 });
  } else if (ext === '.html') {
    const styleRe = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
    let m;
    while ((m = styleRe.exec(content)) !== null) {
      cssChunks.push({ text: m[1], offset: m.index + m[0].indexOf(m[1]) });
    }
  }
  const blocks = [];
  for (const chunk of cssChunks) {
    // Strip comments preserving length/newlines for accurate line numbers
    const stripped = chunk.text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
    const blockRe = /([^{}@;]+)\{([^{}]+)\}/g;
    let bm;
    while ((bm = blockRe.exec(stripped)) !== null) {
      blocks.push({
        selector: bm[1].trim(),
        body: bm[2],
        offset: chunk.offset + bm.index,
        bodyOffset: chunk.offset + bm.index + bm[1].length + 1,
      });
    }
  }
  return { cssChunks, blocks };
}

/**
 * Audit a single file string and return { errors: [], warnings: [] }
 */
export function auditContent(filePath, content, options = {}) {
  const strict = Boolean(options.strict);
  const ext = path.extname(filePath).toLowerCase();
  const relPath = path.isAbsolute(filePath)
    ? path.relative(REPO_ROOT, filePath)
    : filePath;

  const errors = [];
  const warnings = [];
  const add = (severity, rule, line, message) => {
    const item = { file: relPath, line, rule, severity, message };
    if (severity === 'ERROR') errors.push(item);
    else warnings.push(item);
  };

  const isDesignTokenDefinitionFile =
    relPath.endsWith('tokens/tokens.json') ||
    relPath.endsWith('design-system.ts') ||
    relPath.endsWith('design-system.test.ts') ||
    relPath.includes('.test.');

  // Rule 1: LEGACY_HEX_ZERO
  if (!isDesignTokenDefinitionFile) {
    const lower = content.toLowerCase();
    for (const hex of FORBIDDEN_LEGACY_HEXES) {
      let idx = lower.indexOf(hex);
      while (idx !== -1) {
        // Ensure hex boundary (not part of 8-digit hex if different)
        const after = lower[idx + hex.length] || '';
        if (!/[0-9a-f]/i.test(after)) {
          add('ERROR', 'LEGACY_HEX_ZERO', lineNumberAt(content, idx), `Forbidden legacy hex ${hex} found (banned by Midnight Frosted UI palette rules).`);
        }
        idx = lower.indexOf(hex, idx + hex.length);
      }
    }
  }

  // Rule 2: NO_RGB_CHROMATIC_ABERRATION (feColorMatrix channel splitting on displacement glass)
  const feMatrixRe = /<feColorMatrix\b[^>]*values\s*=\s*["']([^"']+)["']/gi;
  let fm;
  while ((fm = feMatrixRe.exec(content)) !== null) {
    const nums = fm[1].trim().split(/[\s,]+/).map(Number);
    // Detect single-channel R/G/B isolation matrix (classic chromatic aberration trick)
    if (nums.length >= 15) {
      const diagSum = (nums[0] || 0) + (nums[6] || 0) + (nums[12] || 0);
      if (diagSum > 0 && diagSum <= 1.01) {
        add(
          'ERROR',
          'NO_RGB_CHROMATIC_ABERRATION',
          lineNumberAt(content, fm.index),
          'RGB channel-splitting <feColorMatrix> detected. Midnight Frosted UI mandates Low Monochrome Refraction with ZERO color-changing chromatic aberration.'
        );
      }
    }
  }

  // Rule 2b: Excessive SVG refraction displacement scale (> 10px)
  const displaceRe = /<feDisplacementMap\b[^>]*scale\s*=\s*["'](\d+(?:\.\d+)?)["']/gi;
  let dm;
  while ((dm = displaceRe.exec(content)) !== null) {
    const scaleVal = parseFloat(dm[1]);
    if (scaleVal > 10) {
      add(
        'ERROR',
        'LOW_REFRACTION_SCALE_CAP',
        lineNumberAt(content, dm.index),
        `<feDisplacementMap scale="${scaleVal}"> exceeds max allowed scale 10 (use low monochrome scale 6–8).`
      );
    }
  }

  // CSS-level structural rules (CSS / SCSS / HTML <style>)
  const { cssChunks, blocks } = extractCssBlocks(content, ext);
  const allCssText = cssChunks.map((c) => c.text).join('\n');

  // Rule 3: NO_THICK_GLASS_BEVEL (> 2px border on glass/frosted/dock/pill classes)
  const glassSelRe = /(frosted|glass|pill|dock|shell|btn-primary|btn-navy)/i;
  for (const blk of blocks) {
    if (glassSelRe.test(blk.selector) && !/accordion/i.test(blk.selector)) {
      const borderRe = /border(?:-(?:top|right|bottom|left))?(?:-width)?\s*:\s*([0-9.]+)px/gi;
      let bm;
      while ((bm = borderRe.exec(blk.body)) !== null) {
        const px = parseFloat(bm[1]);
        if (px > 2) {
          add(
            'ERROR',
            'NO_THICK_GLASS_BEVEL',
            lineNumberAt(content, blk.bodyOffset + bm.index),
            `Border width ${px}px on "${blk.selector}" violates paper-thin 1px specular rim rule (never thick glass bevels > 2px).`
          );
        }
      }
    }

    // Rule 4: NO_OVERFLOW_HIDDEN_ON_SHELL
    if (/\.(frosted-shell|app-shell)\b/i.test(blk.selector)) {
      const ovRe = /overflow(?:-x|-y)?\s*:\s*hidden\b/gi;
      let om;
      while ((om = ovRe.exec(blk.body)) !== null) {
        add(
          'ERROR',
          'NO_OVERFLOW_HIDDEN_ON_SHELL',
          lineNumberAt(content, blk.bodyOffset + om.index),
          `"${blk.selector}" uses overflow: hidden, which breaks sticky sidebars and causes pointed corners at narrow widths. Use "overflow: clip" instead.`
        );
      }
    }

    // Rule 5: CONCENTRIC_DOCK_PARITY (Floating docks & buttons inside floating docks MUST be 9999px)
    const isDockSel = /\.(frosted-float|floating-dock|capsule-dock)\b/i.test(blk.selector);
    if (isDockSel) {
      const isPseudo = /::(?:before|after)\b/i.test(blk.selector);
      const radRe = /border-radius\s*:\s*([^;]+);/gi;
      let rm;
      while ((rm = radRe.exec(blk.body)) !== null) {
        const raw = rm[1].trim();
        const isCapsule = /9999px|999px|var\(--r-pill\)|var\(--radius-pill\)/i.test(raw) || (isPseudo && /^inherit$/i.test(raw));
        if (!isCapsule) {
          add(
            'ERROR',
            'CONCENTRIC_DOCK_PARITY',
            lineNumberAt(content, blk.bodyOffset + rm.index),
            `Floating dock selector "${blk.selector}" uses border-radius: ${raw}. Concentric Corner Parity mandates 9999px capsule corners on floating docks and all controls inside them.`
          );
        }
      }
    }

    // Rule 6: CANONICAL_RADIUS_SCALE
    const allowedSet = strict ? STRICT_RADII_PX : LEGACY_COMPAT_RADII_PX;
    const radAllRe = /border(?:-(?:top|bottom)-(?:left|right))?-radius\s*:\s*([^;]+);/gi;
    let ra;
    while ((ra = radAllRe.exec(blk.body)) !== null) {
      const valStr = ra[1];
      const pxMatches = valStr.matchAll(/(\d+(?:\.\d+)?)px/g);
      for (const pm of pxMatches) {
        const px = parseFloat(pm[1]);
        if (!allowedSet.has(px)) {
          add(
            strict ? 'ERROR' : 'WARN',
            'CANONICAL_RADIUS_SCALE',
            lineNumberAt(content, blk.bodyOffset + ra.index),
            `Off-scale border-radius ${px}px in "${blk.selector}". Approved v2027.3 radii: Architectural {14, 10, 8, 7, 5}px or Capsule 9999px.`
          );
        }
      }
    }

    // Rule 9: SYMMETRIC_HORIZONTAL_PADDING (4-value shorthand padding T R B L where R !== L on symmetric surfaces)
    const symSurfaceRe = /(card|modal|dock|frosted-float|pill|track|btn|panel|header|sheet|dialog)/i;
    if (symSurfaceRe.test(blk.selector) && !/input|select|search|icon|chevron|checkbox|radio|badge|nav-item/i.test(blk.selector)) {
      const pad4Re = /(?:^|[;\s])padding\s*:\s*([0-9.]+(?:px|rem|em)?)\s+([0-9.]+(?:px|rem|em)?)\s+([0-9.]+(?:px|rem|em)?)\s+([0-9.]+(?:px|rem|em)?)\s*;/gi;
      let p4;
      while ((p4 = pad4Re.exec(blk.body)) !== null) {
        const rightVal = p4[2].trim();
        const leftVal = p4[4].trim();
        if (rightVal !== leftVal) {
          add(
            strict ? 'ERROR' : 'WARN',
            'SYMMETRIC_HORIZONTAL_PADDING',
            lineNumberAt(content, blk.bodyOffset + p4.index),
            `Asymmetric horizontal padding (${rightVal} right vs ${leftVal} left) in "${blk.selector}". Bilateral symmetry requires padding-left === padding-right.`
          );
        }
      }
    }

    // Rule 10: NO_UNEQUAL_CARD_GRID_TRACKS (asymmetric fractional columns like 1.3fr 0.8fr 1fr on card grids)
    if (/(card|queue|grid|kpi|tiles|gallery|split)/i.test(blk.selector) && !/(shell|layout|sidebar|app|workspace|split-rail)/i.test(blk.selector)) {
      const gtcRe = /grid-template-columns\s*:\s*([^;]+);/gi;
      let gm;
      while ((gm = gtcRe.exec(blk.body)) !== null) {
        const val = gm[1].trim();
        const frVals = [...val.matchAll(/([0-9.]+)fr\b/g)].map((m) => parseFloat(m[1]));
        if (frVals.length >= 2 && new Set(frVals).size > 1) {
          add(
            strict ? 'ERROR' : 'WARN',
            'NO_UNEQUAL_CARD_GRID_TRACKS',
            lineNumberAt(content, blk.bodyOffset + gm.index),
            `Unequal grid tracks "${val}" in "${blk.selector}". Use symmetric equal tracks (e.g. repeat(N, minmax(0, 1fr))).`
          );
        }
      }
    }

    // Rule 11: NO_HARDCODED_DOCK_LEFT_OFFSET (floating docks must be mathematically centered, never eyeballed px left)
    if (isDockSel) {
      const leftPxRe = /(?:^|[;\s])left\s*:\s*(\d+(?:\.\d+)?)px\s*;/gi;
      let lm;
      while ((lm = leftPxRe.exec(blk.body)) !== null) {
        if (parseFloat(lm[1]) > 0) {
          add(
            'ERROR',
            'NO_HARDCODED_DOCK_LEFT_OFFSET',
            lineNumberAt(content, blk.bodyOffset + lm.index),
            `Hardcoded pixel offset "left: ${lm[1]}px" on "${blk.selector}". Center floating docks mathematically with left: 50% + transform: translateX(-50%) or symmetric flex centering.`
          );
        }
      }
    }

    // Rule 13: MOBILE_FIXED_NAV_OVERRIDDEN (bottom nav must remain position: fixed, never stripped by relative/static or blanket shell child rule)
    if (/(?:^|[\s.>])(bottom-nav|mf-bottom-nav|suite-bottom-nav)\b/i.test(blk.selector)) {
      const posRe = /position\s*:\s*(relative|static)\b/i;
      const pm = posRe.exec(blk.body);
      if (pm) {
        add(
          'ERROR',
          'MOBILE_FIXED_NAV_OVERRIDDEN',
          lineNumberAt(content, blk.bodyOffset + pm.index),
          `"${blk.selector}" sets position: ${pm[1]}, breaking fixed thumb-zone bottom navigation on mobile. Use position: fixed and mount outside overflow: clip shells.`
        );
      }
    }
    if (/\.(frosted-shell|app-shell|suite-shell|mf-shell)\s*>\s*(?:\*|:not\([^)]*\))$/i.test(blk.selector) && !/bottom-nav/i.test(blk.selector)) {
      const posRe = /position\s*:\s*relative\b/i;
      const pm = posRe.exec(blk.body);
      if (pm) {
        add(
          strict ? 'ERROR' : 'WARN',
          'MOBILE_FIXED_NAV_OVERRIDDEN',
          lineNumberAt(content, blk.bodyOffset + pm.index),
          `Blanket direct-child selector "${blk.selector}" sets position: relative without excluding .bottom-nav/.mobile-drawer, risking breaking fixed mobile navigation.`
        );
      }
    }

    // Rule 15: MOBILE_DRAWER_ROW_TOO_SHORT (drawer nav links/buttons must be >= 42px / 44px touch target)
    if (/(mobile-drawer|mf-mobile-drawer)[\s\S]*\.(nav-link|nav-item|nav-roadmap-item)\b/i.test(blk.selector)) {
      const hRe = /(?:^|[;\s])(?:min-)?height\s*:\s*([0-9.]+)px\s*;/gi;
      let hm;
      while ((hm = hRe.exec(blk.body)) !== null) {
        const px = parseFloat(hm[1]);
        if (px > 0 && px < 42) {
          add(
            'ERROR',
            'MOBILE_DRAWER_ROW_TOO_SHORT',
            lineNumberAt(content, blk.bodyOffset + hm.index),
            `Mobile drawer navigation row "${blk.selector}" sets height ${px}px (< 42px floor; use >= 44px touch target).`
          );
        }
      }
    }
  }

  // Rule 14: MOBILE_INPUT_FONT_BELOW_16PX (mobile media queries setting input/select/textarea font-size < 16px trigger iOS Safari auto-zoom)
  for (const chunk of cssChunks) {
    const stripped = chunk.text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
    const mediaRe = /@media[^{]*max-width\s*:\s*(\d+)px[^{]*\{/gi;
    let mm;
    while ((mm = mediaRe.exec(stripped)) !== null) {
      const maxW = parseInt(mm[1], 10);
      if (maxW > 768) continue;
      // Brace-match the media block body
      let depth = 1;
      let pos = mm.index + mm[0].length;
      const bodyStart = pos;
      while (pos < stripped.length && depth > 0) {
        if (stripped[pos] === '{') depth++;
        else if (stripped[pos] === '}') depth--;
        pos++;
      }
      const mediaBody = stripped.slice(bodyStart, pos - 1);
      const innerRe = /([^{}@;]+)\{([^{}]+)\}/g;
      let ib;
      while ((ib = innerRe.exec(mediaBody)) !== null) {
        const sel = ib[1].trim();
        const body = ib[2];
        if (/(?:^|[\s,>])(input|select|textarea|\.mf-input|\.mf-select)\b/i.test(sel) && !/checkbox|radio|color|range/i.test(sel)) {
          const fsRe = /font-size\s*:\s*([0-9.]+)(px|rem)\s*;/gi;
          let fm2;
          while ((fm2 = fsRe.exec(body)) !== null) {
            const val = parseFloat(fm2[1]);
            const pxEq = fm2[2].toLowerCase() === 'rem' ? val * 16 : val;
            if (pxEq > 0 && pxEq < 16) {
              add(
                'ERROR',
                'MOBILE_INPUT_FONT_BELOW_16PX',
                lineNumberAt(content, chunk.offset + bodyStart + ib.index + ib[1].length + 1 + fm2.index),
                `Mobile form control "${sel}" uses font-size ${fm2[1]}${fm2[2]} (< 16px), triggering iOS Safari auto-zoom on focus. Use font-size: 16px.`
              );
            }
          }
        }
      }
    }
  }

  // Rule 12: NO_INLINE_MIN_HEIGHT_OVERRIDE in JSX/TSX (breaks uniform sibling toolbar alignment)
  if (ext === '.tsx' || ext === '.jsx') {
    const inlineMinHRe = /style=\{\{[^}]*\bminHeight\s*:/g;
    let im;
    while ((im = inlineMinHRe.exec(content)) !== null) {
      add(
        strict ? 'ERROR' : 'WARN',
        'NO_INLINE_MIN_HEIGHT_OVERRIDE',
        lineNumberAt(content, im.index),
        'Inline style={{ minHeight: ... }} override detected. Use canonical height tokens so sibling toolbar controls stay uniformly aligned.'
      );
    }
  }

  // Rule 7: REDUCED_TRANSPARENCY_AND_MOTION (if CSS uses backdrop-filter)
  if (allCssText && /backdrop-filter\s*:/i.test(allCssText)) {
    const hasReducedTrans = /prefers-reduced-transparency\s*:\s*reduce/i.test(allCssText);
    const hasReducedMotion = /prefers-reduced-motion\s*:\s*reduce/i.test(allCssText);
    if (!hasReducedTrans) {
      add(
        'ERROR',
        'REDUCED_TRANSPARENCY_REQUIRED',
        1,
        'Stylesheet uses backdrop-filter without @media (prefers-reduced-transparency: reduce) fallback.'
      );
    }
    if (!hasReducedMotion) {
      add(
        'ERROR',
        'REDUCED_MOTION_REQUIRED',
        1,
        'Stylesheet uses backdrop-filter without @media (prefers-reduced-motion: reduce) fallback.'
      );
    }
  }

  // Rule 8: NO_PASTEL_OR_NEON_ON_FROSTED (strict mode check for v2027.3 Midnight Navy frosted apps)
  if (strict && !isDesignTokenDefinitionFile) {
    const lower = content.toLowerCase();
    for (const hex of FORBIDDEN_FROSTED_HEXES) {
      let idx = lower.indexOf(hex);
      while (idx !== -1) {
        const after = lower[idx + hex.length] || '';
        if (!/[0-9a-f]/i.test(after)) {
          add(
            'ERROR',
            'NO_PASTEL_OR_NEON_ON_FROSTED',
            lineNumberAt(content, idx),
            `Hex ${hex} is banned in v2027.3 Midnight Navy Frosted UI (use Midnight Navy #051122–#091d38 backdrops & Royal Navy #1f5698→#153d72 CTAs).`
          );
        }
        idx = lower.indexOf(hex, idx + hex.length);
      }
    }
  }

  return { errors, warnings };
}

function runSelfTest() {
  const cases = [
    {
      name: 'Catches legacy coral/indigo hex',
      file: 'test.css',
      strict: true,
      content: '.card { color: #4f46e5; background: #f43f5e; }',
      expectRule: 'LEGACY_HEX_ZERO',
    },
    {
      name: 'Catches RGB chromatic aberration feColorMatrix',
      file: 'test.html',
      strict: true,
      content: '<svg><filter><feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/></filter></svg>',
      expectRule: 'NO_RGB_CHROMATIC_ABERRATION',
    },
    {
      name: 'Catches excessive displacement scale > 10',
      file: 'test.html',
      strict: true,
      content: '<svg><filter><feDisplacementMap scale="28"/></filter></svg>',
      expectRule: 'LOW_REFRACTION_SCALE_CAP',
    },
    {
      name: 'Catches thick glass bevel (> 2px)',
      file: 'test.css',
      strict: true,
      content: '.frosted-card { border: 4px solid rgba(255,255,255,0.8); }',
      expectRule: 'NO_THICK_GLASS_BEVEL',
    },
    {
      name: 'Catches overflow: hidden on frosted-shell',
      file: 'test.css',
      strict: true,
      content: '.frosted-shell { overflow: hidden; border-radius: 14px; }',
      expectRule: 'NO_OVERFLOW_HIDDEN_ON_SHELL',
    },
    {
      name: 'Catches non-concentric rectangular floating dock',
      file: 'test.css',
      strict: true,
      content: '.frosted-float { border-radius: 14px; }',
      expectRule: 'CONCENTRIC_DOCK_PARITY',
    },
    {
      name: 'Catches missing prefers-reduced-transparency/motion',
      file: 'test.css',
      strict: true,
      content: '.frosted-bar { backdrop-filter: blur(24px); }',
      expectRule: 'REDUCED_TRANSPARENCY_REQUIRED',
    },
    {
      name: 'Catches off-scale radius in strict mode',
      file: 'test.css',
      strict: true,
      content: '.card { border-radius: 18px; }',
      expectRule: 'CANONICAL_RADIUS_SCALE',
    },
    {
      name: 'Catches pastel sky / neon cyan hex in strict mode',
      file: 'test.css',
      strict: true,
      content: '.stage { background: #d8ecfc; } .cta { background: #0ea5e9; }',
      expectRule: 'NO_PASTEL_OR_NEON_ON_FROSTED',
    },
    {
      name: 'Catches asymmetric horizontal padding on cards',
      file: 'test.css',
      strict: true,
      content: '.card { padding: 16px 24px 16px 12px; }',
      expectRule: 'SYMMETRIC_HORIZONTAL_PADDING',
    },
    {
      name: 'Catches unequal fractional tracks in card grids',
      file: 'test.css',
      strict: true,
      content: '.card-grid { display: grid; grid-template-columns: 1.4fr 0.8fr 1fr; }',
      expectRule: 'NO_UNEQUAL_CARD_GRID_TRACKS',
    },
    {
      name: 'Catches eyeballed pixel left offset on floating dock',
      file: 'test.css',
      strict: true,
      content: '.frosted-float { border-radius: 9999px; left: 360px; }',
      expectRule: 'NO_HARDCODED_DOCK_LEFT_OFFSET',
    },
    {
      name: 'Catches inline minHeight override in TSX',
      file: 'Toolbar.tsx',
      strict: true,
      content: 'export const T = () => <button style={{ minHeight: 46 }}>Save</button>;',
      expectRule: 'NO_INLINE_MIN_HEIGHT_OVERRIDE',
    },
    {
      name: 'Catches mobile fixed bottom-nav overridden to relative',
      file: 'mobile.css',
      strict: true,
      content: '.mf-bottom-nav { position: relative; }',
      expectRule: 'MOBILE_FIXED_NAV_OVERRIDDEN',
    },
    {
      name: 'Catches mobile form input font-size below 16px iOS anti-zoom floor',
      file: 'mobile.css',
      strict: true,
      content: '@media (max-width: 768px) { input { font-size: 14px; } }',
      expectRule: 'MOBILE_INPUT_FONT_BELOW_16PX',
    },
    {
      name: 'Catches mobile drawer navigation row below 42px touch target floor',
      file: 'mobile.css',
      strict: true,
      content: '.mobile-drawer .nav-link { min-height: 31px; }',
      expectRule: 'MOBILE_DRAWER_ROW_TOO_SHORT',
    },
    {
      name: 'Passes 100% compliant v2027.4 Wildwood Design System Desktop + Mobile CSS',
      file: 'clean.css',
      strict: true,
      content: `
        .stage { background: linear-gradient(155deg, #051122 0%, #091d38 48%, #040d1b 100%); }
        .frosted-shell { overflow: clip; border-radius: 14px; border: 1px solid rgba(255,255,255,0.52); backdrop-filter: blur(28px) saturate(140%); }
        .solid-pane { background: #ffffff; border-radius: 10px; border: 1px solid #e2eaf3; }
        .btn-navy { border-radius: 8px; background: linear-gradient(180deg, #1f5698, #153d72); color: #ffffff; }
        .frosted-float { border-radius: 9999px; }
        .frosted-float .btn-navy { border-radius: 9999px; }
        .mf-bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; }
        .mobile-drawer .nav-link { min-height: 44px; }
        @media (max-width: 768px) { input, select { font-size: 16px; } }
        @media (prefers-reduced-transparency: reduce) { .frosted-shell { backdrop-filter: none; background: #f7fafe; } }
        @media (prefers-reduced-motion: reduce) { * { transition: none; transform: none; } }
      `,
      expectClean: true,
    },
  ];

  let passed = 0;
  for (const tc of cases) {
    const res = auditContent(tc.file, tc.content, { strict: tc.strict });
    if (tc.expectClean) {
      if (res.errors.length === 0 && res.warnings.length === 0) {
        passed++;
        console.log(`  PASS  ${tc.name}`);
      } else {
        console.error(`  FAIL  ${tc.name}:`, res.errors, res.warnings);
        process.exitCode = 1;
      }
    } else {
      const hit = res.errors.some((e) => e.rule === tc.expectRule);
      if (hit) {
        passed++;
        console.log(`  PASS  ${tc.name} -> caught ${tc.expectRule}`);
      } else {
        console.error(`  FAIL  ${tc.name}: expected ${tc.expectRule}, got`, res.errors);
        process.exitCode = 1;
      }
    }
  }
  console.log(`\nSelf-test summary: ${passed}/${cases.length} assertions passed.`);
}

// CLI Entrypoint
const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  runSelfTest();
} else {
  const strict = args.includes('--strict');
  const paths = args.filter((a) => !a.startsWith('--'));
  const targets =
    paths.length > 0
      ? paths.map((p) => path.resolve(process.cwd(), p))
      : [
          path.join(REPO_ROOT, 'src'),
          path.join(REPO_ROOT, 'index.html'),
          path.join(REPO_ROOT, 'demos'),
        ];

  const files = targets.flatMap((t) => collectFiles(t));
  let totalErrors = 0;
  let totalWarnings = 0;

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const { errors, warnings } = auditContent(file, content, { strict });
    for (const e of errors) {
      totalErrors++;
      console.error(`ERROR [${e.rule}] ${e.file}:${e.line} — ${e.message}`);
    }
    for (const w of warnings) {
      totalWarnings++;
      if (args.includes('--verbose')) {
        console.warn(`WARN  [${w.rule}] ${w.file}:${w.line} — ${w.message}`);
      }
    }
  }

  console.log(
    `\nWildwood Design System Audit (${strict ? 'STRICT v2027.4' : 'WORKSPACE'}): scanned ${files.length} files — ${totalErrors} error(s), ${totalWarnings} advisory warning(s).`
  );
  if (totalErrors > 0) process.exit(1);
}
