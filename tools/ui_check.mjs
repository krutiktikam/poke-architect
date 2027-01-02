import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const val = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};

const root = process.cwd();
const configPath = path.resolve(root, val('--config') || 'tools/ui_check.config.json');
const configDir = path.dirname(configPath);
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
let cfg;
try {
  cfg = readJson(configPath);
} catch (e) {
  console.log(`FATAL cannot read config ${configPath}: ${String(e.message).split('\n')[0]}`);
  process.exit(2);
}

const only = val('--only');
const shotsDir = val('--shots') ? path.resolve(root, val('--shots')) : null;
const verbose = flag('--verbose');
const fullPage = flag('--full');

const viewports = cfg.viewports || [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 639, height: 800 },
  { width: 640, height: 800 },
  { width: 767, height: 800 },
  { width: 768, height: 1024 },
  { width: 1023, height: 768 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
];
const themes = cfg.themes || ['light', 'dark'];
const base = new URL(cfg.baseUrl);
const api = cfg.api || {};
const settleMs = cfg.settleMs ?? 800;

const seed = {};
for (const [key, value] of Object.entries(cfg.seed || {})) {
  if (typeof value === 'string' && value.startsWith('@')) {
    seed[key] = JSON.stringify(readJson(path.resolve(configDir, value.slice(1))));
  } else {
    seed[key] = typeof value === 'string' ? value : JSON.stringify(value);
  }
}

const stubBodies = {};
for (const [key, value] of Object.entries(api.stubs || {})) {
  stubBodies[key] =
    typeof value === 'string' && value.startsWith('@')
      ? fs.readFileSync(path.resolve(configDir, value.slice(1)), 'utf8')
      : JSON.stringify(value);
}
const stubKeys = Object.keys(stubBodies).sort((a, b) => b.length - a.length);
const defaultBody = JSON.stringify(api.default ?? []);

const pwPath = path.resolve(root, cfg.playwrightFrom || 'frontend/node_modules/@playwright/test');
const { chromium } = createRequire(import.meta.url)(pwPath);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function isUp(url) {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForServer(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isUp(url)) return;
    await sleep(400);
  }
  throw new Error(`Server did not become ready at ${url}`);
}

function startServer() {
  if (!cfg.devServer) return null;
  const opts = {
    cwd: path.resolve(root, cfg.devServer.cwd || '.'),
    shell: true,
    stdio: 'ignore',
  };
  if (process.platform !== 'win32') opts.detached = true;
  return spawn(cfg.devServer.command, cfg.devServer.args || [], opts);
}

function stopServer(server) {
  if (!server || !server.pid) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { shell: true, stdio: 'ignore' });
  } else {
    try {
      process.kill(-server.pid);
    } catch {
      server.kill();
    }
  }
}

const measureContain = (a) => {
  const fromEl = document.querySelector(a.from);
  if (!fromEl) return { error: `element not found: ${a.from}` };
  const box = a.closest ? fromEl.closest(a.closest) : fromEl.parentElement;
  if (!box) return { error: `container not found: ${a.closest}` };
  const rect = (el) => {
    const b = el.getBoundingClientRect();
    return {
      x: +b.left.toFixed(2),
      y: +b.top.toFixed(2),
      r: +b.right.toFixed(2),
      b: +b.bottom.toFixed(2),
      w: +b.width.toFixed(2),
      h: +b.height.toFixed(2),
    };
  };
  const label = (el) =>
    el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 24) || el.tagName.toLowerCase();
  const cr = rect(box);
  const kids = Array.from(box.querySelectorAll(a.children || '*')).filter((el) => {
    const b = el.getBoundingClientRect();
    return b.width > 0 && b.height > 0;
  });
  const items = kids.map((el, i) => ({ name: `${el.tagName.toLowerCase()}:${label(el)}#${i}`, rect: rect(el) }));
  const tol = a.tol ?? 0.5;
  const overflows = [];
  for (const it of items) {
    const left = +(cr.x - it.rect.x).toFixed(2);
    const right = +(it.rect.r - cr.r).toFixed(2);
    const top = +(cr.y - it.rect.y).toFixed(2);
    const bottom = +(it.rect.b - cr.b).toFixed(2);
    if (left > tol || right > tol || top > tol || bottom > tol) {
      overflows.push({
        name: it.name,
        left: left > tol ? left : 0,
        right: right > tol ? right : 0,
        top: top > tol ? top : 0,
        bottom: bottom > tol ? bottom : 0,
      });
    }
  }
  return {
    container: cr,
    items,
    overflows,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  };
};

const measureContrast = (selector) => {
  const el = document.querySelector(selector);
  if (!el) return { error: `contrast element not found: ${selector}` };
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const toRgba = (css) => {
    if (!css || css === 'transparent' || css === 'rgba(0, 0, 0, 0)') return [0, 0, 0, 0];
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000000';
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const blend = (fg, bg) => {
    const a = fg[3] + bg[3] * (1 - fg[3]);
    if (a === 0) return [0, 0, 0, 0];
    return [
      (fg[0] * fg[3] + bg[0] * bg[3] * (1 - fg[3])) / a,
      (fg[1] * fg[3] + bg[1] * bg[3] * (1 - fg[3])) / a,
      (fg[2] * fg[3] + bg[2] * bg[3] * (1 - fg[3])) / a,
      a,
    ];
  };
  const lum = (c) => {
    const ch = [c[0], c[1], c[2]].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const ratio = (c1, c2) => {
    const l1 = lum(c1);
    const l2 = lum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const rgb = (c) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
  const chain = [];
  let cur = el;
  while (cur) {
    chain.unshift(cur);
    if (cur === document.documentElement) break;
    cur = cur.parentElement;
  }
  let bgOut = [255, 255, 255, 1];
  let bgIn = [255, 255, 255, 1];
  for (const node of chain) {
    const col = toRgba(getComputedStyle(node).backgroundColor);
    if (node !== el) bgOut = blend(col, bgOut);
    bgIn = blend(col, bgIn);
  }
  const svg = el.querySelector('svg');
  const cs = getComputedStyle(el);
  const fg = blend(toRgba(svg ? getComputedStyle(svg).color : cs.color), bgIn);
  const border = blend(toRgba(cs.borderTopColor), bgOut);
  return {
    bgIn: rgb(bgIn),
    bgOut: rgb(bgOut),
    fg: rgb(fg),
    fgRatio: +ratio(fg, bgIn).toFixed(2),
    border: rgb(border),
    borderRatio: +ratio(border, bgOut).toFixed(2),
    hasBorder: parseFloat(cs.borderTopWidth) > 0,
  };
};

const measurePage = (a) => {
  const iw = window.innerWidth;
  const tol = 0.5;
  const ignoreSelectors = ['[aria-hidden="true"]', ...(a.ignore || [])];
  const ignored = (el) => ignoreSelectors.some((s) => el.closest(s));
  const describe = (el) => {
    const b = el.getBoundingClientRect();
    const cls = typeof el.className === 'string' ? el.className : '';
    return {
      tag: el.tagName.toLowerCase(),
      cls: cls.replace(/\s+/g, ' ').slice(0, 70),
      text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30),
      x: +b.left.toFixed(1),
      r: +b.right.toFixed(1),
      w: +b.width.toFixed(1),
      h: +b.height.toFixed(1),
    };
  };
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const b = el.getBoundingClientRect();
    return b.width > 0 && b.height > 0;
  };
  const inScroller = (el) => {
    let p = el.parentElement;
    while (p && p !== document.body && p !== document.documentElement) {
      const ox = getComputedStyle(p).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
      p = p.parentElement;
    }
    return false;
  };
  const all = Array.from(document.body.querySelectorAll('*')).filter((el) => visible(el) && !ignored(el));
  const offSet = new Set(
    all.filter((el) => {
      const b = el.getBoundingClientRect();
      return (b.right > iw + tol || b.left < -tol) && !inScroller(el);
    })
  );
  const offscreen = all.filter((el) => offSet.has(el) && !offSet.has(el.parentElement));
  const clipped = all.filter((el) => {
    const cs = getComputedStyle(el);
    return (
      (cs.overflowX === 'hidden' || cs.overflowX === 'clip') &&
      el.scrollWidth > el.clientWidth + 1 &&
      cs.textOverflow !== 'ellipsis'
    );
  });
  let small = [];
  if (iw <= (a.tapMaxViewport ?? 768)) {
    small = all.filter((el) => {
      if (!el.matches('a, button, [role="button"], input:not([type="hidden"]), select, textarea')) return false;
      if (getComputedStyle(el).display === 'inline') return false;
      const b = el.getBoundingClientRect();
      return b.width < 44 || b.height < 44;
    });
  }
  return {
    innerWidth: iw,
    scrollWidth: document.documentElement.scrollWidth,
    offscreenCount: offscreen.length,
    offscreen: offscreen.slice(0, 12).map(describe),
    clippedCount: clipped.length,
    clipped: clipped.slice(0, 12).map((el) => ({ ...describe(el), sw: el.scrollWidth, cw: el.clientWidth })),
    smallCount: small.length,
    small: small.slice(0, 10).map(describe),
  };
};

const counters = { errors: 0, warnings: 0, combos: 0, blocked: 0, stubbed: 0 };

async function openPage(browser, vp, theme, route, pageErrors) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await context.newPage();
  page.on('pageerror', (e) => pageErrors.push(String(e.message).replace(/\s+/g, ' ').slice(0, 160)));
  await page.route(api.match || '**/api/**', (r) => {
    const u = new URL(r.request().url());
    if (
      u.origin === base.origin &&
      (u.pathname.startsWith('/src/') || u.pathname.startsWith('/node_modules/') || u.pathname.startsWith('/@'))
    ) {
      return r.continue();
    }
    counters.stubbed += 1;
    const key = stubKeys.find((k) => u.pathname.startsWith(k));
    return r.fulfill({ status: 200, contentType: 'application/json', body: key ? stubBodies[key] : defaultBody });
  });
  for (const origin of cfg.blockOrigins || []) {
    await page.route(`${origin}/**`, (r) => {
      counters.blocked += 1;
      return r.abort();
    });
  }
  await page.addInitScript(
    ({ themeKey, t, s }) => {
      try {
        if (themeKey) localStorage.setItem(themeKey, t);
        for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
      } catch {
        // storage unavailable
      }
    },
    { themeKey: cfg.themeKey, t: theme, s: seed }
  );
  try {
    await page.goto(base.origin + route, { waitUntil: 'networkidle', timeout: 20000 });
  } catch {
    console.log(`  WARN networkidle timeout on ${route}, continuing`);
  }
  await page.waitForTimeout(settleMs);
  return { context, page };
}

function fail(line) {
  counters.errors += 1;
  console.log(line);
}

function warn(line) {
  counters.warnings += 1;
  console.log(line);
}

async function shot(page, check, route, vp, theme, state) {
  if (!shotsDir) return;
  fs.mkdirSync(shotsDir, { recursive: true });
  const name = `${check.name}-${route.replace(/[^a-z0-9]+/gi, '_')}-${vp.width}x${vp.height}-${theme}-${state}.png`;
  await page.screenshot({ path: path.join(shotsDir, name), fullPage: fullPage && check.type === 'page' });
}

async function runContain(browser, check) {
  const states = check.states || [{ name: 'default' }];
  const contrastStates = check.contrast?.states || [states[0].name];
  for (const vp of viewports) {
    for (const theme of themes) {
      for (const state of states) {
        const pageErrors = [];
        const { context, page } = await openPage(browser, vp, theme, check.route, pageErrors);
        const tag = `${check.name} ${vp.width}x${vp.height} ${theme} ${state.name}`;
        counters.combos += 1;
        try {
          if (state.click) {
            await page.locator(state.click).first().click({ timeout: 5000 });
            await page.waitForTimeout(200);
          }
          const rep = await page.evaluate(measureContain, {
            from: check.from,
            closest: check.closest,
            children: check.children,
            tol: check.tol,
          });
          if (rep.error) {
            fail(`[${tag}] ERROR ${rep.error}`);
          } else {
            const c = rep.container;
            console.log(
              `[${tag}] container=(${c.x},${c.y}->${c.r},${c.b} ${c.w}x${c.h}) children=${rep.items.length} overflowing=${rep.overflows.length} scroll=${rep.scrollWidth}/${rep.innerWidth}`
            );
            if (verbose) {
              for (const it of rep.items) {
                console.log(`    ${it.name} (${it.rect.x},${it.rect.y}->${it.rect.r},${it.rect.b} ${it.rect.w}x${it.rect.h})`);
              }
            }
            for (const ov of rep.overflows) {
              fail(`  OVERFLOW [${tag}] ${ov.name} left=${ov.left}px right=${ov.right}px top=${ov.top}px bottom=${ov.bottom}px`);
            }
            if (rep.scrollWidth > rep.innerWidth) {
              fail(`  PAGE-SCROLL [${tag}] scrollWidth=${rep.scrollWidth} > innerWidth=${rep.innerWidth}`);
            }
          }
          if (check.contrast && contrastStates.includes(state.name)) {
            const min = check.contrast.min ?? 3;
            const k = await page.evaluate(measureContrast, check.contrast.selector);
            if (k.error) {
              fail(`[${tag}] ERROR ${k.error}`);
            } else {
              console.log(
                `  CONTRAST [${tag}] fg=${k.fg} on ${k.bgIn} (${k.fgRatio}:1) border=${k.border} vs ${k.bgOut} (${k.borderRatio}:1)`
              );
              if (k.fgRatio < min) fail(`  LOW-CONTRAST [${tag}] icon/text ${k.fgRatio}:1 < ${min}:1`);
              if (k.hasBorder && k.borderRatio < min) fail(`  LOW-CONTRAST [${tag}] border ${k.borderRatio}:1 < ${min}:1`);
            }
          }
          for (const msg of pageErrors) fail(`  PAGE-ERROR [${tag}] ${msg}`);
          await shot(page, check, check.route, vp, theme, state.name);
        } catch (e) {
          fail(`[${tag}] ERROR ${String(e.message).split('\n')[0]}`);
        }
        await context.close();
      }
    }
  }
}

async function runPage(browser, check) {
  for (const vp of viewports) {
    for (const theme of themes) {
      const pageErrors = [];
      const { context, page } = await openPage(browser, vp, theme, check.route, pageErrors);
      const tag = `${check.name} ${check.route} ${vp.width}x${vp.height} ${theme}`;
      counters.combos += 1;
      try {
        const rep = await page.evaluate(measurePage, { ignore: check.ignore, tapMaxViewport: check.tapMaxViewport });
        console.log(
          `[${tag}] offscreen=${rep.offscreenCount} clipped=${rep.clippedCount} smallTap=${rep.smallCount} scroll=${rep.scrollWidth}/${rep.innerWidth}`
        );
        for (const o of rep.offscreen) {
          fail(`  OFFSCREEN [${tag}] <${o.tag}> x=${o.x} r=${o.r} w=${o.w} "${o.text}" class="${o.cls}"`);
        }
        for (const o of rep.clipped) {
          fail(`  CLIPPED [${tag}] <${o.tag}> scrollWidth=${o.sw} > clientWidth=${o.cw} "${o.text}" class="${o.cls}"`);
        }
        if (rep.scrollWidth > rep.innerWidth) {
          fail(`  PAGE-SCROLL [${tag}] scrollWidth=${rep.scrollWidth} > innerWidth=${rep.innerWidth}`);
        }
        for (const o of rep.small) {
          warn(`  SMALL-TAP [${tag}] <${o.tag}> ${o.w}x${o.h} "${o.text}" class="${o.cls}"`);
        }
        for (const msg of pageErrors) fail(`  PAGE-ERROR [${tag}] ${msg}`);
        await shot(page, check, check.route, vp, theme, 'page');
      } catch (e) {
        fail(`[${tag}] ERROR ${String(e.message).split('\n')[0]}`);
      }
      await context.close();
    }
  }
}

let server = null;
let browser = null;
try {
  console.log(`ui_check config=${path.relative(root, configPath)} baseUrl=${cfg.baseUrl} viewports=${viewports.length} themes=${themes.join(',')}`);
  const already = await isUp(cfg.baseUrl);
  if (!already) {
    server = startServer();
    await waitForServer(cfg.baseUrl);
  }
  browser = await chromium.launch();
  for (const check of cfg.checks || []) {
    if (only && check.name !== only) continue;
    if (check.type === 'contain') await runContain(browser, check);
    else if (check.type === 'page') await runPage(browser, check);
    else fail(`ERROR unknown check type: ${check.type}`);
  }
  console.log(
    `SUMMARY errors=${counters.errors} warnings=${counters.warnings} combos=${counters.combos} blockedRequests=${counters.blocked} stubbedRequests=${counters.stubbed}`
  );
  process.exitCode = counters.errors > 0 ? 1 : 0;
} catch (e) {
  console.log(`FATAL ${String(e.message).split('\n')[0]}`);
  process.exitCode = 2;
} finally {
  if (browser) await browser.close();
  stopServer(server);
}
