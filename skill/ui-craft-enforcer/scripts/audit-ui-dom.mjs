#!/usr/bin/env node
/**
 * ui-craft-enforcer — Zero-Dependency Live Computed-DOM UI Craft & Symmetry Auditor
 *
 * Launches headless Chrome / Chromium over CDP (Node >= 22 built-in WebSocket & fetch)
 * and evaluates live computed styles, glyph bounding boxes, concentric corner parity,
 * bilateral symmetry, dead space, overflow, brand palette rules, and mobile tap targets
 * across routes, interactive states, and viewports — optionally capturing 2x Retina 1:1
 * zoomed PNG crops for every flagged violation and spotlight component.
 *
 * License: MIT
 */

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const DEFAULT_APPROVED_RADII = [5, 7, 8, 9, 10, 13, 14];
const DEFAULT_VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900, mobile: false },
  { name: "narrow", width: 900, height: 900, mobile: false },
  { name: "mobile", width: 390, height: 844, mobile: true },
];

function findChromeBinary() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  for (const cmd of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]) {
    const res = spawnSync("which", [cmd], { encoding: "utf8" });
    if (res.status === 0 && res.stdout.trim()) return res.stdout.trim();
  }
  throw new Error(
    "Chrome/Chromium binary not found. Install Chrome or set CHROME_PATH=/path/to/chrome."
  );
}

function hexToRgbTuple(hex) {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, `#${full.toLowerCase()}`];
}

function parseViewportList(list) {
  return list
    .map((spec) => {
      if (typeof spec === "object" && spec.width) return spec;
      const [w, h] = String(spec).toLowerCase().split("x").map(Number);
      const name = w <= 480 ? "mobile" : w <= 960 ? "narrow" : "desktop";
      return { name, width: w, height: h || 900, mobile: w <= 480 };
    })
    .filter((v) => v.width > 0);
}

function printHelp() {
  console.log(`
ui-craft-enforcer — Live Computed-DOM UI Craft & Symmetry Auditor (MIT)

Usage:
  node scripts/audit-ui-dom.mjs [options]

Options:
  --base <url>                 Base URL to audit (default: http://localhost:3000)
  --routes <r1,r2,...>         Comma-separated routes to inspect (default: /)
  --viewports <w1xh1,...>      Comma-separated viewports (default: 1440x900,900x900,390x844)
  --config <path>              Load JSON config (see examples/ui-craft.config.example.json)
  --radii <n1,n2,...>          Approved architectural px radii (default: 5,7,8,9,10,13,14)
  --allow-any-rounded          Only ban 0px square corners; skip strict radius ladder check
  --forbidden-colors <h1,...>  Comma-separated banned hex colors (e.g. #4f46e5,#38bdf8)
  --max-border <px>            Maximum allowed border width in px (default: 2)
  --click-tabs <selector>      Click through matching tab elements on each route
  --click-open <selector>      Click an interactive trigger (dropdown/modal) and re-audit
  --ignore <s1,s2,...>         CSS selectors exempted from geometry/color checks
  --check-mobile-hero          Require hero image & primary CTA above fold on mobile "/"
  --out <dir>                  Output directory for summary.json and PNG crops
  --crops                      Save 2x Retina 1:1 crops for every violation & spotlight
  --strict                     Exit with code 1 if any violation is detected (CI gate)
  --port <num>                 Chrome remote debugging port
  --self-test                  Run built-in live Chrome self-test against bad & good fixtures
  --help                       Show this help message
`);
}

function parseArgs(argv) {
  const opts = {
    base: process.env.AUDIT_BASE || "http://localhost:3000",
    routes: ["/"],
    viewports: DEFAULT_VIEWPORTS,
    approvedRadii: DEFAULT_APPROVED_RADII,
    allowAnyRounded: false,
    forbiddenColors: [],
    maxBorderWidth: 2,
    allow4pxLeftRail: ["details[open]"],
    interactive: [],
    spotlights: [
      ["hero", "main section:first-of-type, .hero, .mkt-hero"],
      ["dialog", "[role='dialog']"],
      ["menu", "[role='menu']"],
    ],
    ignore: [],
    checkMobileHero: false,
    outDir: process.env.AUDIT_OUT || path.join(os.tmpdir(), "ui-craft-audit"),
    crops: false,
    strict: false,
    selfTest: false,
    help: false,
    port: 9240 + Math.floor(Math.random() * 60),
  };

  // Pre-load --config first so CLI flags can override it
  const cfgIdx = argv.indexOf("--config");
  if (cfgIdx !== -1 && argv[cfgIdx + 1]) {
    const raw = JSON.parse(fs.readFileSync(argv[cfgIdx + 1], "utf8"));
    if (raw.base) opts.base = String(raw.base).replace(/\/$/, "");
    if (Array.isArray(raw.routes) && raw.routes.length) opts.routes = raw.routes;
    if (Array.isArray(raw.viewports) && raw.viewports.length) {
      opts.viewports = parseViewportList(raw.viewports);
    }
    if (Array.isArray(raw.approvedRadii)) opts.approvedRadii = raw.approvedRadii.map(Number);
    if (typeof raw.allowAnyRounded === "boolean") opts.allowAnyRounded = raw.allowAnyRounded;
    if (Array.isArray(raw.forbiddenColors)) opts.forbiddenColors = raw.forbiddenColors;
    if (typeof raw.maxBorderWidth === "number") opts.maxBorderWidth = raw.maxBorderWidth;
    if (Array.isArray(raw.allow4pxLeftRail)) opts.allow4pxLeftRail = raw.allow4pxLeftRail;
    if (Array.isArray(raw.interactive)) opts.interactive = raw.interactive;
    if (Array.isArray(raw.spotlights)) opts.spotlights = raw.spotlights;
    if (Array.isArray(raw.ignore)) opts.ignore = raw.ignore;
    if (typeof raw.checkMobileHero === "boolean") opts.checkMobileHero = raw.checkMobileHero;
  }

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--self-test") opts.selfTest = true;
    else if (a === "--config") i++;
    else if (a === "--base" && argv[i + 1]) opts.base = argv[++i].replace(/\/$/, "");
    else if (a === "--out" && argv[i + 1]) opts.outDir = argv[++i];
    else if (a === "--routes" && argv[i + 1]) {
      opts.routes = argv[++i]
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (a === "--viewports" && argv[i + 1]) {
      opts.viewports = parseViewportList(argv[++i].split(",").map((s) => s.trim()));
    } else if (a === "--radii" && argv[i + 1]) {
      opts.approvedRadii = argv[++i]
        .split(",")
        .map((n) => Number(n.trim()))
        .filter((n) => Number.isFinite(n) && n > 0);
    } else if (a === "--allow-any-rounded") opts.allowAnyRounded = true;
    else if (a === "--forbidden-colors" && argv[i + 1]) {
      opts.forbiddenColors = argv[++i]
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (a === "--max-border" && argv[i + 1]) {
      opts.maxBorderWidth = Number(argv[++i]);
    } else if (a === "--click-tabs" && argv[i + 1]) {
      opts.interactive.push({ route: "*", viewports: ["desktop", "mobile"], clickTabs: argv[++i] });
    } else if (a === "--click-open" && argv[i + 1]) {
      opts.interactive.push({
        route: "*",
        viewports: ["desktop"],
        clickOpen: argv[++i],
        label: "interactive_open",
      });
    } else if (a === "--ignore" && argv[i + 1]) {
      opts.ignore.push(
        ...argv[++i]
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      );
    } else if (a === "--check-mobile-hero") opts.checkMobileHero = true;
    else if (a === "--crops") opts.crops = true;
    else if (a === "--strict") opts.strict = true;
    else if (a === "--port" && argv[i + 1]) opts.port = Number(argv[++i]);
  }

  opts.forbiddenRgbTuples = opts.forbiddenColors.map(hexToRgbTuple).filter(Boolean);
  return opts;
}

function slugify(str) {
  return (
    str
      .replace(/^\//, "home_")
      .replace(/[^a-z0-9]+/gi, "_")
      .replace(/^_+|_+$/g, "")
      .toLowerCase() || "root"
  );
}

async function waitForWsUrl(port) {
  for (let i = 0; i < 45; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("Headless Chrome CDP did not start in time.");
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const listeners = new Map();
    ws.addEventListener("open", () => {
      resolve({
        send(method, params = {}) {
          const id = nextId++;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        once(eventName, timeoutMs = 25000) {
          return new Promise((res, rej) => {
            const timer = setTimeout(
              () => rej(new Error(`Timeout waiting for ${eventName}`)),
              timeoutMs
            );
            const arr = listeners.get(eventName) || [];
            arr.push((params) => {
              clearTimeout(timer);
              res(params);
            });
            listeners.set(eventName, arr);
          });
        },
        close() {
          ws.close();
        },
      });
    });
    ws.addEventListener("error", reject);
    ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      } else if (msg.method && listeners.has(msg.method)) {
        const arr = listeners.get(msg.method);
        listeners.delete(msg.method);
        for (const fn of arr) fn(msg.params);
      }
    });
  });
}

/**
 * Injected browser inspection function — runs live against rendered DOM geometry & styles.
 */
const PAGE_AUDIT_FN = String((cfg) => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const isDesktop = vw >= 960;
  const isMobile = vw <= 480;

  const violations = [];
  const spotlights = [];

  const APPROVED_ARCH_RADII = cfg.approvedRadii || [5, 7, 8, 9, 10, 13, 14];
  const ALLOW_ANY_ROUNDED = Boolean(cfg.allowAnyRounded);
  const FORBIDDEN_HEXES = cfg.forbiddenRgbTuples || [];
  const MAX_BORDER = typeof cfg.maxBorderWidth === "number" ? cfg.maxBorderWidth : 2;
  const ALLOW_4PX_LEFT_SELECTORS = cfg.allow4pxLeftRail || ["details[open]"];
  const IGNORE_SELECTORS = cfg.ignore || [];
  const CHECK_MOBILE_HERO = Boolean(cfg.checkMobileHero);

  function safeMatches(el, selectors) {
    if (!selectors || !selectors.length) return false;
    for (const sel of selectors) {
      try {
        if (el.matches(sel) || el.closest(sel)) return true;
      } catch {}
    }
    return false;
  }

  function parsePx(v) {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  }

  function parseRgba(str) {
    if (!str || str === "transparent" || str === "none") return null;
    const m = str.match(
      /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/
    );
    if (!m) return null;
    return {
      r: Math.round(Number(m[1])),
      g: Math.round(Number(m[2])),
      b: Math.round(Number(m[3])),
      a: m[4] === undefined ? 1 : Number(m[4]),
    };
  }

  function describeEl(el) {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : "";
    const cls =
      typeof el.className === "string" && el.className.trim()
        ? "." + el.className.trim().split(/\s+/).slice(0, 3).join(".")
        : "";
    return `${tag}${id}${cls}`;
  }

  function textSample(el) {
    return (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 68);
  }

  function absRect(el) {
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.left + scrollX),
      y: Math.round(r.top + scrollY),
      width: Math.round(r.width),
      height: Math.round(r.height),
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
    };
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) {
      return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  }

  function isCapsule(cs, r) {
    const tl = parsePx(cs.borderTopLeftRadius);
    const minSide = Math.min(r.width, r.height);
    if (minSide <= 0) return false;
    return tl >= minSide / 2 - 1.5 && tl >= 10;
  }

  function hasPaintedBg(cs) {
    if (cs.backgroundImage && cs.backgroundImage !== "none") return true;
    const rgba = parseRgba(cs.backgroundColor);
    return Boolean(rgba && rgba.a > 0.03);
  }

  function hasVisibleBorderAllSides(cs) {
    const sides = [
      [cs.borderTopWidth, cs.borderTopStyle, cs.borderTopColor],
      [cs.borderRightWidth, cs.borderRightStyle, cs.borderRightColor],
      [cs.borderBottomWidth, cs.borderBottomStyle, cs.borderBottomColor],
      [cs.borderLeftWidth, cs.borderLeftStyle, cs.borderLeftColor],
    ];
    return sides.every(([w, st, col]) => {
      if (parsePx(w) < 0.5 || st === "none") return false;
      const rgba = parseRgba(col);
      return !rgba || rgba.a > 0.04;
    });
  }

  function isFlushClippedByRoundedAncestor(el, rect) {
    let p = el.parentElement;
    let depth = 0;
    while (p && depth < 4) {
      const pcs = getComputedStyle(p);
      const ov = `${pcs.overflow} ${pcs.overflowX} ${pcs.overflowY}`;
      const pr = p.getBoundingClientRect();
      const pRad = parsePx(pcs.borderTopLeftRadius);
      if ((ov.includes("hidden") || ov.includes("clip")) && pRad >= 5) {
        const innerLeft = pr.left + parsePx(pcs.borderLeftWidth);
        const innerRight = pr.right - parsePx(pcs.borderRightWidth);
        const innerTop = pr.top + parsePx(pcs.borderTopWidth);
        const innerBottom = pr.bottom - parsePx(pcs.borderBottomWidth);
        const flushLeft = Math.abs(rect.left - innerLeft) <= 2.5;
        const flushRight = Math.abs(rect.right - innerRight) <= 2.5;
        const flushTop = Math.abs(rect.top - innerTop) <= 2.5;
        const flushBottom = Math.abs(rect.bottom - innerBottom) <= 2.5;
        if (flushLeft && flushRight && (flushTop || flushBottom)) return true;
        if ((flushLeft && flushTop && flushBottom) || (flushRight && flushTop && flushBottom)) {
          return true;
        }
        if (flushTop && flushBottom && p.matches("[role='group'], [role='tablist'], .segmented")) {
          return true;
        }
        if (flushLeft && flushRight && !hasPaintedBg(getComputedStyle(el))) return true;
      }
      p = p.parentElement;
      depth++;
    }
    return false;
  }

  function addViolation(severity, rule, el, message, extra = {}) {
    violations.push({
      severity,
      rule,
      selector: el ? describeEl(el) : "document",
      text: el ? textSample(el) : "",
      rect: el ? absRect(el) : null,
      message,
      ...extra,
    });
  }

  // RULE 1: Document-level Horizontal Overflow
  if (document.documentElement.scrollWidth > vw + 1) {
    addViolation(
      "ERROR",
      "DOCUMENT_HORIZONTAL_OVERFLOW",
      document.documentElement,
      `scrollWidth (${document.documentElement.scrollWidth}px) exceeds innerWidth (${vw}px).`
    );
  }

  function isIgnoredDevEl(el) {
    if (!el) return true;
    const tag = el.tagName.toLowerCase();
    if (tag.includes("nextjs") || tag === "script" || tag === "style" || tag === "noscript") {
      return true;
    }
    if (el.closest("nextjs-portal, [data-nextjs-toast], [data-nextjs-dialog]")) return true;
    if (safeMatches(el, IGNORE_SELECTORS)) return true;
    return false;
  }

  const allEls = Array.from(document.querySelectorAll("body *")).filter(
    (el) => !isIgnoredDevEl(el) && isVisible(el)
  );

  for (const el of allEls) {
    const tag = el.tagName.toLowerCase();
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const clsStr = typeof el.className === "string" ? el.className : "";
    const painted = hasPaintedBg(cs);
    const bordered = hasVisibleBorderAllSides(cs);
    const shadowed = cs.boxShadow && cs.boxShadow !== "none";
    const tl = parsePx(cs.borderTopLeftRadius);
    const tr = parsePx(cs.borderTopRightRadius);
    const bl = parsePx(cs.borderBottomLeftRadius);
    const br = parsePx(cs.borderBottomRightRadius);
    const maxR = Math.max(tl, tr, bl, br);
    const capsule = isCapsule(cs, rect);

    // RULE 2: Forbidden Legacy / Off-Brand Computed Colors
    if (FORBIDDEN_HEXES.length > 0) {
      for (const prop of ["backgroundColor", "color"]) {
        const rgba = parseRgba(cs[prop]);
        if (rgba && rgba.a > 0.2) {
          for (const [fr, fg, fb, hex] of FORBIDDEN_HEXES) {
            if (
              Math.abs(rgba.r - fr) <= 2 &&
              Math.abs(rgba.g - fg) <= 2 &&
              Math.abs(rgba.b - fb) <= 2
            ) {
              addViolation(
                "ERROR",
                "FORBIDDEN_BRAND_COLOR",
                el,
                `Computed ${prop} matches banned hex ${hex} (rgb(${rgba.r},${rgba.g},${rgba.b})).`
              );
              break;
            }
          }
        }
      }
    }

    // RULE 3: Thick Borders (> maxBorderWidth, allowing optional 4px left rail)
    const bWidths = {
      top: parsePx(cs.borderTopWidth),
      right: parsePx(cs.borderRightWidth),
      bottom: parsePx(cs.borderBottomWidth),
      left: parsePx(cs.borderLeftWidth),
    };
    const allow4pxLeft = safeMatches(el, ALLOW_4PX_LEFT_SELECTORS);
    for (const [side, w] of Object.entries(bWidths)) {
      if (w > MAX_BORDER + 0.5 && !(side === "left" && allow4pxLeft && w <= 4.5)) {
        addViolation(
          "ERROR",
          "THICK_BORDER_VIOLATION",
          el,
          `Border-${side} width is ${w}px (max allowed is ${MAX_BORDER}px).`
        );
      }
    }

    // RULE 4: NO_SQUARE_BOXES & OFF_SCALE_RADIUS
    const structuralSkip = new Set([
      "html", "body", "main", "section", "header", "footer", "nav",
      "table", "thead", "tbody", "tfoot", "tr", "td", "th", "colgroup", "col",
      "svg", "path", "rect", "circle", "line", "polyline", "polygon", "g", "defs", "hr",
      "ul", "ol", "li", "dl", "dt", "dd", "p", "span", "strong", "em", "small", "label",
      "h1", "h2", "h3", "h4", "h5", "h6", "a",
    ]);
    const isFullBleedBar = rect.left <= 2 && rect.right >= vw - 2;
    const isStyledBox =
      (painted || bordered || shadowed) &&
      rect.width >= 26 &&
      rect.height >= 18 &&
      !isFullBleedBar &&
      ![
        "table", "thead", "tbody", "tr", "td", "th", "svg", "path",
        "header", "footer", "nav", "section", "main",
      ].includes(tag);

    const isInlineTextOnly = structuralSkip.has(tag) && !painted && !bordered && !shadowed;

    if (isStyledBox && !isInlineTextOnly) {
      const flushClipped = isFlushClippedByRoundedAncestor(el, rect);
      const isDirectChildOfDetails = Boolean(
        el.parentElement && el.parentElement.tagName === "DETAILS"
      );
      const isDrawerEdge =
        rect.right >= vw - 2 && rect.height >= vh - 4 && tl >= 8 && bl >= 8;

      if (!flushClipped && !isDirectChildOfDetails && !isDrawerEdge) {
        if (tl === 0 || tr === 0 || bl === 0 || br === 0) {
          addViolation(
            "ERROR",
            "NO_SQUARE_BOXES",
            el,
            `Painted/bordered box has square 0px corner(s) (computed radii: ${tl}px ${tr}px ${br}px ${bl}px) and is not flush-clipped by a rounded ancestor.`
          );
        } else if (!capsule && !ALLOW_ANY_ROUNDED) {
          const nearApproved = (val) =>
            APPROVED_ARCH_RADII.some((ok) => Math.abs(val - ok) <= 0.6);
          const isCircle =
            Math.abs(rect.width - rect.height) <= 3 && tl >= rect.width / 2 - 1.5;
          if (
            !isCircle &&
            (!nearApproved(tl) || !nearApproved(tr) || !nearApproved(bl) || !nearApproved(br))
          ) {
            addViolation(
              "ERROR",
              "OFF_SCALE_RADIUS",
              el,
              `Computed border-radius (${tl}px ${tr}px ${br}px ${bl}px) is outside approved scale {${APPROVED_ARCH_RADII.join(", ")}}px or full capsule.`
            );
          }
        }
      }
    }

    // RULE 5: PILL / BADGE / BUBBLE — Single-Line, Centered, Zero Wasted Space
    const looksLikePillClass =
      /(?:^|[\s_-])(pill|badge|eyebrow|kicker|rank|chip|tag|status)(?:$|[\s_-])/i.test(clsStr) &&
      !/(?:^|[\s_-])(bar|track|dock|group|list|grid|wrap|container|row|dot|switch|toggle|tags|pills|badges|chips|stage|stages|card|cal-chip|calendar-chip|btn-primary|btn-secondary)(?:$|[\s_-])|__(meta|body|copy|thumb|title|desc)/i.test(
        clsStr
      ) &&
      rect.height <= 56 &&
      el.childElementCount <= 3;
    const isSmallBubble =
      (looksLikePillClass ||
        (capsule && rect.height <= 46 && rect.width <= 380 && (painted || bordered))) &&
      !el.matches(
        "nav, input, select, textarea, [role='switch'], [role='tablist'], [role='radiogroup'], .floating-dock, .frosted-float"
      ) &&
      !(tag === "button" && /(btn|button|submit|cta)/i.test(clsStr) && !/(?:^|[\s_-])(pill|badge|chip|tag)(?:$|[\s_-])/i.test(clsStr));

    if (isSmallBubble && rect.width >= 24 && rect.height >= 16) {
      const txt = textSample(el);
      if (txt.length > 0) {
        const padL = parsePx(cs.paddingLeft);
        const padR = parsePx(cs.paddingRight);

        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const lineRects = [];
        let node;
        while ((node = walker.nextNode())) {
          if (!node.nodeValue || !node.nodeValue.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const lr of Array.from(range.getClientRects())) {
            if (lr.width > 1 && lr.height > 1) lineRects.push(lr);
          }
        }

        const lines = [];
        for (const lr of lineRects) {
          let grp = lines.find((g) => Math.abs(g.top - lr.top) <= 5);
          if (!grp) {
            grp = { top: lr.top, left: lr.left, right: lr.right, bottom: lr.bottom };
            lines.push(grp);
          } else {
            grp.left = Math.min(grp.left, lr.left);
            grp.right = Math.max(grp.right, lr.right);
            grp.bottom = Math.max(grp.bottom, lr.bottom);
          }
        }

        let contentLeft = lines.length ? Math.min(...lines.map((l) => l.left)) : rect.left + padL;
        let contentRight = lines.length
          ? Math.max(...lines.map((l) => l.right))
          : rect.right - padR;
        for (const child of Array.from(el.children)) {
          if (!isVisible(child)) continue;
          const cr = child.getBoundingClientRect();
          contentLeft = Math.min(contentLeft, cr.left);
          contentRight = Math.max(contentRight, cr.right);
        }

        const leftGap = contentLeft - rect.left;
        const rightGap = rect.right - contentRight;
        const isCompactStatusPill = looksLikePillClass || txt.length <= 28;

        if (lines.length >= 2 && isCompactStatusPill) {
          addViolation(
            "ERROR",
            "PILL_WRAPPED_MULTILINE",
            el,
            `Pill/badge wrapped onto ${lines.length} lines ("${txt}"). Keep compact pills single-line (white-space: nowrap; flex-shrink: 0).`
          );
        }

        if (Math.abs(leftGap - rightGap) > 8 && rect.width > 40) {
          addViolation(
            "ERROR",
            "BUBBLE_ASYMMETRIC_WASTED_SPACE",
            el,
            `Bubble has asymmetric inner dead space (leftGap=${Math.round(leftGap)}px vs rightGap=${Math.round(rightGap)}px, width=${Math.round(rect.width)}px) for "${txt}". Center text and hug content tightly.`
          );
        }

        const isCenteredSegmentedThumb =
          Boolean(el.closest("[role='tablist'], [role='radiogroup'], .segmented")) &&
          Math.abs(leftGap - rightGap) <= 4;
        const innerContentWidth = contentRight - contentLeft;
        const expectedW = innerContentWidth + padL + padR + 4;
        if (lines.length === 1 && !isCenteredSegmentedThumb && rect.width - expectedW > 24) {
          addViolation(
            "ERROR",
            "STRETCHED_PILL_WASTED_SPACE",
            el,
            `Single-line pill is stretched (${Math.round(rect.width)}px wide for ${Math.round(innerContentWidth)}px text). Use width: fit-content; align-self: flex-start.`
          );
        }
      }
    }

    // RULE 6: Concentric Corner Parity
    // 6A: Capsule track/dock must not wrap rectangular buttons
    if (
      capsule &&
      (painted || bordered) &&
      rect.width > rect.height * 2.0 &&
      rect.height >= 28 &&
      rect.height <= 96
    ) {
      for (const b of el.querySelectorAll(":scope > button, :scope > a")) {
        if (!isVisible(b)) continue;
        const bcs = getComputedStyle(b);
        const brRect = b.getBoundingClientRect();
        const bRad = parsePx(bcs.borderTopLeftRadius);
        const isPillBtn = bRad >= Math.min(brRect.width, brRect.height) / 2 - 2;
        if (!isPillBtn && (hasPaintedBg(bcs) || hasVisibleBorderAllSides(bcs))) {
          addViolation(
            "ERROR",
            "CONCENTRIC_CORNER_PARITY",
            b,
            `Button inside capsule bar (${describeEl(el)}) has non-capsule radius ${bRad}px (must be 9999px capsule).`
          );
        }
      }
    }

    // 6B: Nested architectural child cannot exceed parent's architectural radius
    if (isStyledBox && !capsule && maxR >= 5 && maxR <= 24) {
      const parent = el.parentElement;
      if (parent && isVisible(parent)) {
        const pcs = getComputedStyle(parent);
        const pr = parent.getBoundingClientRect();
        const pMaxR = Math.max(
          parsePx(pcs.borderTopLeftRadius),
          parsePx(pcs.borderTopRightRadius)
        );
        if (
          (hasPaintedBg(pcs) || hasVisibleBorderAllSides(pcs)) &&
          !isCapsule(pcs, pr) &&
          pMaxR >= 5 &&
          pMaxR <= 24 &&
          maxR > pMaxR + 1
        ) {
          addViolation(
            "ERROR",
            "CONCENTRIC_CORNER_PARITY",
            el,
            `Nested box radius (${maxR}px) exceeds parent (${describeEl(parent)}) radius (${pMaxR}px).`
          );
        }
      }
    }

    // RULE 7: Bilateral Horizontal Padding Symmetry (paddingLeft === paddingRight)
    const checkSymmetry =
      (isStyledBox &&
        (tag === "button" ||
          tag === "article" ||
          /(card|box|sheet|panel|modal|pill|badge|eyebrow|head|bar|dock|btn|alert|banner|callout)/i.test(
            clsStr
          ))) &&
      !/(split__copy|indent)/i.test(clsStr);
    if (checkSymmetry) {
      const padL = parsePx(cs.paddingLeft);
      const padR = parsePx(cs.paddingRight);
      if (Math.abs(padL - padR) > 2.5) {
        addViolation(
          "ERROR",
          "ASYMMETRIC_HORIZONTAL_PADDING",
          el,
          `Horizontal padding is asymmetric: padding-left=${padL}px vs padding-right=${padR}px.`
        );
      }
    }

    // RULE 7B: Mathematical Centering Check on Explicitly Centered Elements
    if (
      isDesktop &&
      rect.width >= 220 &&
      (["div", "header", "section", "nav", "h1", "h2"].includes(tag) || el.hasAttribute("data-ui-center")) &&
      (/(center|centered|floating-dock|frosted-float)/i.test(clsStr) || el.hasAttribute("data-ui-center"))
    ) {
      const parent = el.parentElement;
      if (parent && isVisible(parent)) {
        const pcs = getComputedStyle(parent);
        const isSingleColumnParent =
          pcs.display === "block" ||
          (pcs.display.includes("flex") && pcs.flexDirection.startsWith("column"));
        if (isSingleColumnParent) {
          const pr = parent.getBoundingClientRect();
          const pLeft = pr.left + parsePx(pcs.paddingLeft) + parsePx(pcs.borderLeftWidth);
          const pRight = pr.right - parsePx(pcs.paddingRight) - parsePx(pcs.borderRightWidth);
          const pInnerW = pRight - pLeft;
          if (pInnerW - rect.width >= 40) {
            const leftSpace = rect.left - pLeft;
            const rightSpace = pRight - rect.right;
            if (Math.abs(leftSpace - rightSpace) > 10) {
              addViolation(
                "ERROR",
                "OFF_CENTER_ELEMENT",
                el,
                `Centered element is offset horizontally (leftSpace=${Math.round(leftSpace)}px vs rightSpace=${Math.round(rightSpace)}px inside ${describeEl(parent)}).`
              );
            }
          }
        }
      }
    }

    // RULE 7C: Sibling Control Height Uniformity on Horizontal Rows
    if (cs.display.includes("flex") && !cs.flexDirection.startsWith("column")) {
      const controls = Array.from(el.children).filter((kid) => {
        if (!isVisible(kid)) return false;
        if (
          !kid.matches(
            "button, a[class*='btn'], input:not([type='checkbox']):not([type='radio']):not([type='hidden']), select"
          )
        ) {
          return false;
        }
        const kcs = getComputedStyle(kid);
        const kr = kid.getBoundingClientRect();
        return (hasPaintedBg(kcs) || hasVisibleBorderAllSides(kcs)) && kr.height >= 26;
      });
      if (controls.length >= 2) {
        const rows = [];
        for (const c of controls) {
          const cr = c.getBoundingClientRect();
          const midY = (cr.top + cr.bottom) / 2;
          let row = rows.find((r) => Math.abs(r.midY - midY) <= 10);
          if (!row) {
            row = { midY, items: [] };
            rows.push(row);
          }
          row.items.push({ el: c, height: cr.height });
        }
        for (const row of rows) {
          if (row.items.length < 2) continue;
          const hs = row.items.map((i) => Math.round(i.height));
          const diff = Math.max(...hs) - Math.min(...hs);
          if (diff > 2.5) {
            addViolation(
              "ERROR",
              "SIBLING_BUTTON_HEIGHT_MISMATCH",
              el,
              `Sibling controls on the same row have mismatched heights [${hs.join(", ")}]px (diff=${diff}px).`
            );
          }
        }
      }
    }

    // RULE 8: Compact Header Bar Single-Word Orphan Wrap (Desktop)
    if (
      isDesktop &&
      el.matches(".mockup-head > span:first-child, .card-head > span:first-child, .preview-head > span:first-child, .mkt-mockup-head > span:first-child")
    ) {
      const range = document.createRange();
      range.selectNodeContents(el);
      const rects = Array.from(range.getClientRects()).filter((r) => r.width > 1 && r.height > 1);
      const lines = [];
      for (const lr of rects) {
        let g = lines.find((x) => Math.abs(x.top - lr.top) <= 5);
        if (!g) lines.push({ top: lr.top, left: lr.left, right: lr.right });
        else {
          g.left = Math.min(g.left, lr.left);
          g.right = Math.max(g.right, lr.right);
        }
      }
      if (lines.length >= 2) {
        const firstW = lines[0].right - lines[0].left;
        const lastW = lines[lines.length - 1].right - lines[lines.length - 1].left;
        if (firstW > 0 && lastW / firstW < 0.36) {
          addViolation(
            "ERROR",
            "COMPACT_BAR_ORPHAN_WRAP",
            el,
            `Compact bar heading wrapped with an orphan final line (${Math.round(lastW)}px vs ${Math.round(firstW)}px) for "${textSample(el)}".`
          );
        }
      }
    }

    // RULE 9: Unexpected Element Horizontal Clipping & Active Tab Visibility
    if (
      el.matches("nav, [role='tablist'], .preset-bar, .pill-bar, .eyebrow, .subnav-tabs, .mf-subnav-scroll, .segmented") &&
      el.scrollWidth > el.clientWidth + 2
    ) {
      const isScrollableTrack = cs.overflowX === "auto" || cs.overflowX === "scroll";
      if (!isScrollableTrack) {
        addViolation(
          "ERROR",
          "ELEMENT_CLIPPED_OVERFLOW",
          el,
          `Element content overflows horizontally (scrollWidth=${el.scrollWidth}px > clientWidth=${el.clientWidth}px).`
        );
      } else if (isMobile) {
        const activeTab = el.querySelector(
          '[data-active="true"], [aria-current="page"], [aria-selected="true"]'
        );
        if (activeTab && isVisible(activeTab)) {
          const ar = activeTab.getBoundingClientRect();
          if (ar.left < rect.left - 4 || ar.right > rect.right + 4) {
            addViolation(
              "ERROR",
              "MOBILE_ACTIVE_TAB_OFFSCREEN",
              activeTab,
              `Active tab "${textSample(activeTab)}" is clipped offscreen (${Math.round(ar.left)}..${Math.round(ar.right)}px outside track ${Math.round(rect.left)}..${Math.round(rect.right)}px). Auto-center active tab via track.scrollLeft on load.`
            );
          }
        }
      }
    }

    // RULE 10: Mobile Ergonomics & Wildwood Mobile Heuristics (<= 480px)
    if (isMobile) {
      // 10A: Mobile Touch Targets (>= 42px floor, 44px target)
      if (
        el.matches(
          "button.btn, a.btn, .mf-btn, .btn-primary, .btn-secondary, .menu-btn, .subnav-tab, .mf-subnav-tab, .segmented > button, .segmented > a, .mf-bottom-nav a, .suite-bottom-nav a, .mobile-drawer .nav-link, .mf-mobile-drawer .mf-nav-item"
        ) &&
        rect.height < 42
      ) {
        addViolation(
          "ERROR",
          "MOBILE_TOUCH_TARGET_TOO_SMALL",
          el,
          `Mobile control height is ${Math.round(rect.height)}px (minimum 44px recommended, 42px floor).`
        );
      }

      // 10B: Mobile iOS Safari Anti-Zoom Input Floor (font-size >= 16px)
      if (
        el.matches(
          "input:not([type='checkbox']):not([type='radio']):not([type='hidden']):not([type='range']):not([type='color']):not([type='file']), select, textarea"
        )
      ) {
        const fsPx = parsePx(cs.fontSize);
        if (fsPx > 0 && fsPx < 15.5) {
          addViolation(
            "ERROR",
            "MOBILE_INPUT_ZOOM_FLOOR",
            el,
            `Mobile form control computed font-size is ${fsPx}px (< 16px iOS anti-zoom floor).`
          );
        }
      }

      // 10C: Crushed SVG Icons inside flex rows (missing flex-shrink: 0)
      if (tag === "svg" && !el.closest(".sr-only")) {
        const minDim = Math.min(rect.width, rect.height);
        const maxDim = Math.max(rect.width, rect.height);
        const attrW = parseFloat(el.getAttribute("width") || "0");
        const attrH = parseFloat(el.getAttribute("height") || "0");
        const expectedIcon = (attrW >= 12 && attrH >= 12) || maxDim >= 12;
        if (expectedIcon && minDim > 0 && minDim < 10) {
          addViolation(
            "ERROR",
            "MOBILE_CRUSHED_SVG_ICON",
            el,
            `SVG icon crushed to ${Math.round(rect.width)}x${Math.round(rect.height)}px on mobile. Add svg { flex-shrink: 0; }.`
          );
        }
      }

      // 10D: Fixed Bottom Nav Verification (must stay position: fixed inside viewport bottom)
      if (el.matches(".bottom-nav, .suite-bottom-nav, .mf-bottom-nav, [data-mobile-bottom-nav]")) {
        const isFixed = cs.position === "fixed";
        const inBottomViewport = rect.bottom <= vh + 4 && rect.top >= vh - 140;
        if (!isFixed || !inBottomViewport) {
          addViolation(
            "ERROR",
            "MOBILE_BOTTOM_NAV_NOT_FIXED",
            el,
            `Mobile bottom navigation is not viewport-fixed at bottom (position=${cs.position}, top=${Math.round(rect.top)}px, bottom=${Math.round(rect.bottom)}px vs vh=${vh}px). Mount outside overflow: clip shells.`
          );
        }
      }

      // 10E: Mobile Chrome Width Crush (<main> usable inner width must be >= 76% of phone viewport)
      if (tag === "main") {
        const innerW = rect.width - parsePx(cs.paddingLeft) - parsePx(cs.paddingRight);
        if (innerW > 0 && innerW < vw * 0.76) {
          addViolation(
            "ERROR",
            "MOBILE_CHROME_WIDTH_CRUSH",
            el,
            `Main mobile content width is crushed to ${Math.round(innerW)}px (${Math.round((innerW / vw) * 100)}% of ${vw}px viewport; minimum 76%). Collapse desktop bezels edge-to-edge on <= 768px.`
          );
        }
      }

      // 10F: Mobile 2-Column KPI Grid Odd-Last Orphan Check
      if (el.matches(".stats-strip, .stats-strip--4, .mf-kpi-grid, .kpi-grid, .mpop-smoked-kpi-grid")) {
        const cols = cs.display === "grid" ? cs.gridTemplateColumns.split(/\s+/).filter(Boolean) : [];
        const kids = Array.from(el.children).filter(isVisible);
        if (cols.length === 2 && kids.length >= 3 && kids.length % 2 === 1) {
          const lastKid = kids[kids.length - 1];
          const lastW = lastKid.getBoundingClientRect().width;
          if (lastW < rect.width * 0.78) {
            addViolation(
              "ERROR",
              "MOBILE_ORPHAN_KPI_CELL",
              lastKid,
              `Odd final KPI card is stranded at half-width (${Math.round(lastW)}px of ${Math.round(rect.width)}px). Add > :last-child:nth-child(odd) { grid-column: 1 / -1; }.`
            );
          }
        }
      }
    }
  }

  // RULE 11: Desktop Multi-Column Row & Split Height Parity + Dead Space
  if (isDesktop) {
    const rowGrids = new Set();
    for (const el of allEls) {
      if (
        el.matches(
          "body, main, .frosted-shell, .app-shell, [class*='calendar'], [class*='masonry']"
        )
      ) {
        continue;
      }
      const cs = getComputedStyle(el);
      if (cs.display === "grid") {
        const cols = cs.gridTemplateColumns.split(/\s+/).filter(Boolean);
        if (cols.length >= 2 && cols.length <= 4) {
          const kids = Array.from(el.children).filter(isVisible);
          if (
            kids.length >= 2 &&
            kids.every((k) => {
              const kcs = getComputedStyle(k);
              return (
                (hasPaintedBg(kcs) || hasVisibleBorderAllSides(kcs)) &&
                k.getBoundingClientRect().height >= 80
              );
            })
          ) {
            rowGrids.add(el);
          }
        }
      }
    }

    for (const grid of rowGrids) {
      const kids = Array.from(grid.children).filter(isVisible);
      const rows = [];
      for (const kid of kids) {
        const kr = kid.getBoundingClientRect();
        let row = rows.find((r) => Math.abs(r.top - kr.top) <= 10);
        if (!row) {
          row = { top: kr.top, items: [] };
          rows.push(row);
        }
        row.items.push({ el: kid, height: kr.height });
      }
      for (const row of rows) {
        if (row.items.length < 2) continue;
        const heights = row.items.map((i) => Math.round(i.height));
        const diff = Math.max(...heights) - Math.min(...heights);
        if (diff > 5) {
          addViolation(
            "ERROR",
            "UNEVEN_ROW_OR_SPLIT_HEIGHT",
            grid,
            `Side-by-side row items have uneven heights [${heights.join(", ")}]px (diff=${diff}px).`
          );
        }
      }
    }

    // Hollow Upper-Right Section Headers
    for (const hdr of document.querySelectorAll(".section-header, .mkt-section-header")) {
      if (!isVisible(hdr)) continue;
      if (/(center|split)/i.test(hdr.className)) continue;
      const hr = hdr.getBoundingClientRect();
      const pr = hdr.parentElement?.getBoundingClientRect();
      if (pr && pr.width > 700) {
        const leftGap = hr.left - pr.left;
        const rightGap = pr.right - hr.right;
        if (leftGap < 80 && rightGap > pr.width * 0.28) {
          addViolation(
            "ERROR",
            "HOLLOW_UPPER_RIGHT_HEADER",
            hdr,
            `Left-aligned section header stops early (rightGap=${Math.round(rightGap)}px of ${Math.round(pr.width)}px), leaving a hollow upper-right void.`
          );
        }
      }
    }

    // Excessive Internal Vertical Dead Space inside Stretched Cards / Panels
    for (const card of document.querySelectorAll(
      "aside, .card, .verdict-card, .mkt-verdict-banner, .mkt-time-money-card, .panel"
    )) {
      if (!isVisible(card)) continue;
      const cs = getComputedStyle(card);
      if (!hasPaintedBg(cs) && !hasVisibleBorderAllSides(cs)) continue;
      const kids = Array.from(card.children).filter(isVisible);
      if (kids.length < 2) continue;
      for (let i = 0; i < kids.length - 1; i++) {
        const r1 = kids[i].getBoundingClientRect();
        const r2 = kids[i + 1].getBoundingClientRect();
        const gap = Math.round(r2.top - r1.bottom);
        if (gap > 78) {
          addViolation(
            "ERROR",
            "EXCESSIVE_INTERNAL_CARD_VOID",
            card,
            `Blank vertical gap of ${gap}px between ${describeEl(kids[i])} and ${describeEl(kids[i + 1])} inside stretched card.`
          );
        }
      }
    }
  }

  // RULE 12: Optional Mobile Above-the-Fold Hero Verification on "/"
  if (CHECK_MOBILE_HERO && isMobile && window.location.pathname === "/") {
    const heroImg = document.querySelector("main section:first-of-type img, .hero img");
    const heroCta = document.querySelector(
      "main section:first-of-type .btn-primary, .hero .btn-primary"
    );
    if (heroImg && heroImg.getBoundingClientRect().bottom > vh) {
      addViolation(
        "ERROR",
        "MOBILE_HERO_IMAGE_BELOW_FOLD",
        heroImg,
        `Mobile hero image falls below ${vh}px first screen.`
      );
    }
    if (heroCta && heroCta.getBoundingClientRect().bottom > vh) {
      addViolation(
        "ERROR",
        "MOBILE_HERO_CTA_BELOW_FOLD",
        heroCta,
        `Mobile hero primary CTA falls below ${vh}px first screen.`
      );
    }
  }

  for (const [label, sel] of cfg.spotlights || []) {
    try {
      const el = document.querySelector(sel);
      if (el && isVisible(el)) {
        spotlights.push({ label, selector: sel, rect: absRect(el) });
      }
    } catch {}
  }

  return {
    viewport: { vw, vh },
    docHeight: document.documentElement.scrollHeight,
    violationCount: violations.length,
    violations,
    spotlights,
  };
});

async function captureClip(cdp, outPath, rect, pad = 14) {
  const x = Math.max(0, rect.x - pad);
  const y = Math.max(0, rect.y - pad);
  const width = Math.max(40, rect.width + pad * 2);
  const height = Math.max(40, rect.height + pad * 2);
  const { data } = await cdp.send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    captureBeyondViewport: true,
    clip: { x, y, width, height, scale: 2 },
  });
  fs.writeFileSync(outPath, Buffer.from(data, "base64"));
}

async function auditSite(opts) {
  const chromeBin = findChromeBinary();
  fs.mkdirSync(opts.outDir, { recursive: true });
  const violDir = path.join(opts.outDir, "violations");
  const spotDir = path.join(opts.outDir, "spotlights");
  if (opts.crops) {
    fs.mkdirSync(violDir, { recursive: true });
    fs.mkdirSync(spotDir, { recursive: true });
  }

  const userDataDir = path.join(os.tmpdir(), `ui-craft-enforcer-${Date.now()}`);
  const chromeProc = spawn(
    chromeBin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      `--remote-debugging-port=${opts.port}`,
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  const evalConfig = {
    approvedRadii: opts.approvedRadii,
    allowAnyRounded: opts.allowAnyRounded,
    forbiddenRgbTuples: opts.forbiddenRgbTuples,
    maxBorderWidth: opts.maxBorderWidth,
    allow4pxLeftRail: opts.allow4pxLeftRail,
    ignore: opts.ignore,
    checkMobileHero: opts.checkMobileHero,
    spotlights: opts.spotlights,
  };

  const report = {
    base: opts.base,
    timestamp: new Date().toISOString(),
    totalChecks: 0,
    totalViolations: 0,
    byRule: {},
    runs: [],
  };

  try {
    const wsUrl = await waitForWsUrl(opts.port);
    const cdp = await createCdpClient(wsUrl);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");

    async function evalPage(route, vp, stateLabel = "default") {
      const { result } = await cdp.send("Runtime.evaluate", {
        expression: `(${PAGE_AUDIT_FN})(${JSON.stringify(evalConfig)})`,
        returnByValue: true,
      });
      const data = result.value;
      report.totalChecks++;
      report.totalViolations += data.violationCount;
      for (const v of data.violations) {
        report.byRule[v.rule] = (report.byRule[v.rule] || 0) + 1;
      }

      const tag = `${slugify(route)}__${vp.name}__${stateLabel}`;
      const cropFiles = [];

      if (opts.crops) {
        const seenRects = new Set();
        let vIdx = 0;
        for (const v of data.violations) {
          if (!v.rect || v.rect.width < 10 || v.rect.height < 10) continue;
          const key = `${v.rule}_${Math.round(v.rect.x / 20)}_${Math.round(v.rect.y / 20)}`;
          if (seenRects.has(key) || vIdx >= 6) continue;
          seenRects.add(key);
          const cropPath = path.join(violDir, `${tag}__${v.rule}_${++vIdx}.png`);
          try {
            await captureClip(cdp, cropPath, v.rect, 20);
            cropFiles.push(cropPath);
          } catch {}
        }

        if (stateLabel === "default") {
          for (const sp of data.spotlights) {
            const cropPath = path.join(spotDir, `${tag}__${sp.label}.png`);
            try {
              await captureClip(cdp, cropPath, sp.rect, 14);
            } catch {}
          }
        }
      }

      report.runs.push({
        route,
        viewport: vp.name,
        state: stateLabel,
        violationCount: data.violationCount,
        violations: data.violations,
        cropFiles,
      });

      const status = data.violationCount === 0 ? "PASS" : `FAIL (${data.violationCount})`;
      console.log(`[${status}] ${route} @ ${vp.name} (${stateLabel})`);
      for (const v of data.violations) {
        console.log(`   - ${v.rule} | ${v.selector} | ${v.message}`);
      }
    }

    for (const route of opts.routes) {
      for (const vp of opts.viewports) {
        await cdp.send("Emulation.setDeviceMetricsOverride", {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 2,
          mobile: vp.mobile,
        });
        const loadP = cdp.once("Page.loadEventFired", 25000);
        await cdp.send("Page.navigate", { url: `${opts.base}${route}` });
        await loadP;
        await new Promise((r) => setTimeout(r, 350));
        await cdp.send("Runtime.evaluate", {
          expression: `Array.from(document.querySelectorAll('img')).forEach(i => { i.loading = 'eager'; }); window.scrollTo(0, 0);`,
        });
        await new Promise((r) => setTimeout(r, 200));

        await evalPage(route, vp, "default");

        for (const action of opts.interactive) {
          const routeMatches = action.route === "*" || action.route === route;
          const vpMatches = !action.viewports || action.viewports.includes(vp.name);
          if (!routeMatches || !vpMatches) continue;

          if (action.clickTabs) {
            const { result: countRes } = await cdp.send("Runtime.evaluate", {
              expression: `document.querySelectorAll(${JSON.stringify(action.clickTabs)}).length`,
              returnByValue: true,
            });
            const count = countRes.value || 0;
            for (let t = 1; t < count; t++) {
              await cdp.send("Runtime.evaluate", {
                expression: `document.querySelectorAll(${JSON.stringify(action.clickTabs)})[${t}]?.click()`,
              });
              await new Promise((r) => setTimeout(r, 120));
              await evalPage(route, vp, `tab_${t + 1}`);
            }
          }

          if (action.clickOpen) {
            await cdp.send("Runtime.evaluate", {
              expression: `window.scrollTo(0, 0); document.querySelector(${JSON.stringify(action.clickOpen)})?.click()`,
            });
            await new Promise((r) => setTimeout(r, 150));
            await evalPage(route, vp, action.label || "interactive_open");
          }
        }
      }
    }

    cdp.close();
  } finally {
    chromeProc.kill("SIGTERM");
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  }

  const summaryPath = path.join(opts.outDir, "summary.json");
  fs.writeFileSync(summaryPath, JSON.stringify(report, null, 2));
  return { report, summaryPath };
}

/**
 * Built-in Self-Test — Proves headless Chrome catches all major UI defects on bad.html
 * AND reports 0 violations on good.html.
 */
async function runSelfTest() {
  const BAD_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, sans-serif; background: #051122; padding: 24px; }
  .sheet { max-width: 1100px; margin: 0 auto; background: #fff; border-radius: 10px; padding: 24px; }
  .section-header { max-width: 520px; margin-bottom: 18px; }
  .centered-header { width: 420px; margin: 0 0 18px 24px; text-align: center; }
  .mockup { padding: 16px; border: 1px solid #cbd5e1; border-radius: 10px; background: #fff; margin-bottom: 18px; }
  .mockup-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 14px; background: #091d38; color: #fff; width: 495px; font-size: 14px; }
  .status-pill { padding: 4px 10px; border-radius: 9999px; background: #1e3a5f; color: #dbeafe; width: 112px; font-size: 12px; }
  .flex-col { display: flex; flex-direction: column; gap: 10px; margin-bottom: 18px; }
  .stretched-badge { padding: 4px 10px; border-radius: 9999px; background: #e6effa; color: #153d72; font-size: 12px; }
  .offscale-box { border-radius: 16px; padding: 12px 28px 12px 10px; border: 4px solid #38bdf8; background: #38bdf8; color: #051122; margin-bottom: 18px; }
  .capsule-bar { display: inline-flex; gap: 8px; padding: 6px; border-radius: 9999px; background: #f1f5fa; border: 1px solid #cbd5e1; margin-bottom: 18px; }
  .rect-in-capsule { border-radius: 8px; padding: 6px 14px; background: #1f5698; color: #fff; border: none; }
  .toolbar-row { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
  .btn-tall { height: 44px; padding: 0 16px; border-radius: 8px; background: #1f5698; color: #fff; border: none; }
  .btn-short { height: 34px; padding: 0 16px; border-radius: 8px; background: #fff; color: #08182e; border: 1px solid #cbd5e1; }
  .pill-bar { width: 120px; overflow: hidden; white-space: nowrap; display: flex; gap: 8px; padding: 4px; border-radius: 9999px; border: 1px solid #cbd5e1; margin-bottom: 18px; }
  .uneven-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: start; }
  .card { background: #f7fafe; border: 1px solid #e2eaf3; border-radius: 10px; padding: 16px; display: flex; flex-direction: column; }
  .card-tall { min-height: 240px; }
  .bottom-link { margin-top: auto; }
</style></head><body>
  <div class="sheet">
    <div class="section-header"><h2>Hollow Upper Right Header</h2></div>
    <div class="centered-header"><h3>Off-Center Block</h3></div>
    <div class="mockup">
      <div class="mockup-head">
        <span>New Estimate &amp; Inquiry · Acme Studio · Sample preview</span>
        <span class="status-pill">Estimate verified</span>
      </div>
    </div>
    <div class="flex-col">
      <span class="stretched-badge">Stretched Badge</span>
    </div>
    <div class="offscale-box">Off-scale 16px radius + 4px border + asymmetric padding + banned cyan</div>
    <div class="capsule-bar">
      <button class="rect-in-capsule">Rectangular Inside Capsule</button>
    </div>
    <div class="toolbar-row">
      <button class="btn-tall">Primary Action</button>
      <button class="btn-short">Secondary Action</button>
    </div>
    <div class="pill-bar">
      <span>Overview</span><span>Analytics</span><span>Automations</span><span>Settings</span>
    </div>
    <div class="uneven-grid">
      <article class="card"><h3>Short card</h3><p>Only one line.</p></article>
      <article class="card card-tall"><h3>Tall card with internal void</h3><div class="bottom-link">Bottom CTA</div></article>
    </div>
  </div>
</body></html>`;

  const GOOD_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, sans-serif; background: #051122; padding: 24px; }
  .sheet { max-width: 1100px; margin: 0 auto; background: #fff; border-radius: 10px; padding: 24px; }
  .section-header-center { max-width: 680px; margin: 0 auto 20px; text-align: center; }
  .mockup { padding: 0; border: 1px solid #cbd5e1; border-radius: 10px; overflow: clip; background: #fff; margin-bottom: 18px; }
  .mockup-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 11px 14px; border-radius: 10px 10px 0 0; background: #091d38; color: #fff; }
  .status-pill { display: inline-flex; align-items: center; justify-content: center; text-align: center; white-space: nowrap; flex-shrink: 0; width: fit-content; padding: 3px 10px; border-radius: 9999px; background: rgba(147,197,253,0.18); border: 1px solid rgba(147,197,253,0.34); color: #dbeafe; font-size: 12px; }
  .flex-col { display: flex; flex-direction: column; gap: 10px; margin-bottom: 18px; }
  .clean-badge { display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; align-self: flex-start; width: fit-content; padding: 4px 12px; border-radius: 9999px; background: #e6effa; color: #153d72; font-size: 12px; }
  .clean-box { border-radius: 10px; padding: 14px 16px; border: 1px solid #cbd5e1; background: #f7fafe; color: #08182e; margin-bottom: 18px; }
  .capsule-bar { display: inline-flex; gap: 8px; padding: 6px; border-radius: 9999px; background: #f1f5fa; border: 1px solid #cbd5e1; margin-bottom: 18px; }
  .pill-in-capsule { border-radius: 9999px; padding: 6px 14px; background: #1f5698; color: #fff; border: none; }
  .toolbar-row { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
  .btn-uniform-primary { height: 38px; padding: 0 16px; border-radius: 8px; background: #1f5698; color: #fff; border: none; }
  .btn-uniform-secondary { height: 38px; padding: 0 16px; border-radius: 8px; background: #fff; color: #08182e; border: 1px solid #cbd5e1; }
  .pill-bar { display: inline-flex; gap: 8px; padding: 6px 12px; border-radius: 9999px; border: 1px solid #cbd5e1; margin-bottom: 18px; }
  .even-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: stretch; }
  .card { background: #f7fafe; border: 1px solid #e2eaf3; border-radius: 10px; padding: 16px; display: flex; flex-direction: column; gap: 8px; }
</style></head><body>
  <div class="sheet">
    <div class="section-header-center"><h2>Mathematically Centered Header</h2></div>
    <div class="mockup">
      <div class="mockup-head">
        <span>New Estimate &amp; Inquiry · Acme Studio</span>
        <span class="status-pill">Estimate verified</span>
      </div>
    </div>
    <div class="flex-col">
      <span class="clean-badge">Crisp Fitted Badge</span>
    </div>
    <div class="clean-box">Canonical 10px radius + 1px border + symmetrical padding + Royal Navy palette</div>
    <div class="capsule-bar">
      <button class="pill-in-capsule">Capsule Inside Capsule</button>
    </div>
    <div class="toolbar-row">
      <button class="btn-uniform-primary">Primary Action</button>
      <button class="btn-uniform-secondary">Secondary Action</button>
    </div>
    <div class="pill-bar">
      <span>Overview</span><span>Analytics</span><span>Automations</span>
    </div>
    <div class="even-grid">
      <article class="card"><h3>Card One</h3><p>Balanced content row.</p></article>
      <article class="card"><h3>Card Two</h3><p>Equal height with zero dead void.</p></article>
    </div>
  </div>
</body></html>`;

  const BAD_MOBILE_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, sans-serif; background: #051122; padding: 24px; }
  .shell { padding: 20px; background: #f7fafe; border-radius: 14px; }
  main { background: #fff; padding: 24px; border-radius: 10px; }
  .subnav-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; gap: 8px; }
  .subnav-tab { flex-shrink: 0; height: 34px; padding: 0 14px; display: inline-flex; align-items: center; border-radius: 8px; border: 1px solid #cbd5e1; white-space: nowrap; }
  .icon-row { display: flex; align-items: flex-start; gap: 8px; margin: 12px 0; }
  input { width: 100%; height: 44px; font-size: 13px; border-radius: 8px; border: 1px solid #cbd5e1; padding: 0 12px; }
  .mf-kpi-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 12px 0; }
  .kpi { background: #f7fafe; border: 1px solid #e2eaf3; border-radius: 10px; padding: 12px; }
  .mf-bottom-nav { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 900px; background: #f7fafe; }
  .mf-bottom-nav a { height: 36px; display: flex; align-items: center; justify-content: center; }
</style></head><body>
  <div class="shell">
    <main>
      <nav class="subnav-tabs">
        <a class="subnav-tab">General Settings</a>
        <a class="subnav-tab">Website Links</a>
        <a class="subnav-tab">Brand Guide</a>
        <a class="subnav-tab" data-active="true">Connected Accounts</a>
      </nav>
      <div class="icon-row">
        <svg width="20" height="20" viewBox="0 0 24 24"><rect width="24" height="24"/></svg>
        <span>The use of raw or derived user data received from Workspace APIs adheres to the User Data Policy including Limited Use requirements, encrypted per workspace, never sent to AI models or third parties, and disconnected in one click.</span>
      </div>
      <input type="text" value="Small 13px mobile input" />
      <div class="mf-kpi-grid">
        <div class="kpi">KPI 1</div>
        <div class="kpi">KPI 2</div>
        <div class="kpi">KPI 3 Orphan</div>
      </div>
    </main>
    <nav class="mf-bottom-nav"><a>Home</a><a>Projects</a><a>Calendar</a><a>More</a></nav>
  </div>
</body></html>`;

  const GOOD_MOBILE_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, sans-serif; background: #ffffff; }
  svg { flex-shrink: 0; }
  main { background: #fff; padding: 16px 16px 88px; }
  .subnav-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; gap: 8px; }
  .subnav-tab { flex-shrink: 0; height: 44px; padding: 0 14px; display: inline-flex; align-items: center; border-radius: 8px; border: 1px solid #cbd5e1; white-space: nowrap; }
  .icon-row { display: flex; align-items: flex-start; gap: 8px; margin: 12px 0; }
  input { width: 100%; height: 44px; font-size: 16px; border-radius: 8px; border: 1px solid #cbd5e1; padding: 0 12px; }
  .mf-kpi-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 12px 0; }
  .mf-kpi-grid > :last-child:nth-child(odd) { grid-column: 1 / -1; }
  .kpi { background: #f7fafe; border: 1px solid #e2eaf3; border-radius: 10px; padding: 12px; }
  .mf-bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); background: #f7fafe; border-top: 1px solid #cbd5e1; padding: 6px 8px; }
  .mf-bottom-nav a { min-height: 48px; display: flex; align-items: center; justify-content: center; border-radius: 8px; }
</style></head><body>
  <main>
    <nav class="subnav-tabs" id="tabs">
      <a class="subnav-tab">General</a>
      <a class="subnav-tab">Brand</a>
      <a class="subnav-tab" data-active="true">Connected Accounts</a>
    </nav>
    <div class="icon-row">
      <svg width="20" height="20" viewBox="0 0 24 24"><rect width="24" height="24"/></svg>
      <span>Crisp 20px icon preserved with flex-shrink: 0</span>
    </div>
    <input type="text" value="16px iOS anti-zoom input" />
    <div class="mf-kpi-grid">
      <div class="kpi">KPI 1</div>
      <div class="kpi">KPI 2</div>
      <div class="kpi">KPI 3 Full Span</div>
    </div>
  </main>
  <nav class="mf-bottom-nav"><a>Home</a><a>Projects</a><a>Calendar</a><a>More</a></nav>
  <script>
    const t = document.getElementById('tabs');
    const a = t.querySelector('[data-active="true"]');
    if (a) t.scrollLeft = Math.max(0, a.offsetLeft - t.clientWidth / 2 + a.offsetWidth / 2);
  </script>
</body></html>`;

  const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    if (req.url === "/good") res.end(GOOD_HTML);
    else if (req.url === "/bad-mobile") res.end(BAD_MOBILE_HTML);
    else if (req.url === "/good-mobile") res.end(GOOD_MOBILE_HTML);
    else res.end(BAD_HTML);
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    console.log("Running Wildwood ui-craft-enforcer built-in Chrome CDP self-test (Desktop + Mobile)...\n");
    const desktopOpts = parseArgs([
      "--base",
      base,
      "--routes",
      "/bad,/good",
      "--viewports",
      "1440x900",
      "--forbidden-colors",
      "#38bdf8",
      "--out",
      path.join(os.tmpdir(), `ui-craft-selftest-d-${Date.now()}`),
    ]);
    const mobileOpts = parseArgs([
      "--base",
      base,
      "--routes",
      "/bad-mobile,/good-mobile",
      "--viewports",
      "390x844",
      "--out",
      path.join(os.tmpdir(), `ui-craft-selftest-m-${Date.now()}`),
    ]);
    const { report: dReport } = await auditSite(desktopOpts);
    const { report: mReport } = await auditSite(mobileOpts);
    const badRun = dReport.runs.find((r) => r.route === "/bad");
    const goodRun = dReport.runs.find((r) => r.route === "/good");
    const badMobRun = mReport.runs.find((r) => r.route === "/bad-mobile");
    const goodMobRun = mReport.runs.find((r) => r.route === "/good-mobile");
    const caughtRules = new Set([
      ...(badRun?.violations || []).map((v) => v.rule),
      ...(badMobRun?.violations || []).map((v) => v.rule),
    ]);

    const expectedRules = [
      "NO_SQUARE_BOXES",
      "PILL_WRAPPED_MULTILINE",
      "BUBBLE_ASYMMETRIC_WASTED_SPACE",
      "STRETCHED_PILL_WASTED_SPACE",
      "OFF_SCALE_RADIUS",
      "ASYMMETRIC_HORIZONTAL_PADDING",
      "OFF_CENTER_ELEMENT",
      "SIBLING_BUTTON_HEIGHT_MISMATCH",
      "THICK_BORDER_VIOLATION",
      "FORBIDDEN_BRAND_COLOR",
      "CONCENTRIC_CORNER_PARITY",
      "UNEVEN_ROW_OR_SPLIT_HEIGHT",
      "HOLLOW_UPPER_RIGHT_HEADER",
      "EXCESSIVE_INTERNAL_CARD_VOID",
      "COMPACT_BAR_ORPHAN_WRAP",
      "ELEMENT_CLIPPED_OVERFLOW",
      "MOBILE_TOUCH_TARGET_TOO_SMALL",
      "MOBILE_INPUT_ZOOM_FLOOR",
      "MOBILE_CRUSHED_SVG_ICON",
      "MOBILE_BOTTOM_NAV_NOT_FIXED",
      "MOBILE_CHROME_WIDTH_CRUSH",
      "MOBILE_ACTIVE_TAB_OFFSCREEN",
      "MOBILE_ORPHAN_KPI_CELL",
    ];

    const missing = expectedRules.filter((r) => !caughtRules.has(r));
    console.log("\n=== SELF-TEST RESULTS ===");
    console.log(`Desktop bad violations caught: ${badRun?.violationCount ?? 0}`);
    console.log(`Mobile bad violations caught:  ${badMobRun?.violationCount ?? 0}`);
    console.log(`Desktop good violations:       ${goodRun?.violationCount ?? -1} (expected 0)`);
    console.log(`Mobile good violations:        ${goodMobRun?.violationCount ?? -1} (expected 0)`);

    if (missing.length > 0 || (goodRun?.violationCount ?? 1) !== 0 || (goodMobRun?.violationCount ?? 1) !== 0) {
      if (missing.length > 0) console.error("MISSING EXPECTED RULES:", missing);
      if ((goodRun?.violationCount ?? 1) !== 0) console.error("UNEXPECTED DESKTOP GOOD VIOLATIONS:", goodRun?.violations);
      if ((goodMobRun?.violationCount ?? 1) !== 0) console.error("UNEXPECTED MOBILE GOOD VIOLATIONS:", goodMobRun?.violations);
      process.exitCode = 1;
    } else {
      console.log(`ALL ${expectedRules.length} DESKTOP + MOBILE RULES VERIFIED + BOTH GOOD FIXTURES PASSED WITH 0 VIOLATIONS!`);
    }
  } finally {
    server.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }
  if (opts.selfTest) {
    await runSelfTest();
    return;
  }

  const { report, summaryPath } = await auditSite(opts);
  console.log("\n========================================================");
  console.log(
    `UI Craft Enforcer Summary: ${report.totalChecks} audit passes — ${report.totalViolations} violation(s)`
  );
  if (report.totalViolations > 0) {
    console.log("Breakdown by rule:", JSON.stringify(report.byRule, null, 2));
  }
  console.log(`Full JSON report: ${summaryPath}`);
  console.log("========================================================");

  if (opts.strict && report.totalViolations > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("UI Craft Enforcer failed:", err);
  process.exitCode = 1;
});
