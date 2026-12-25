// Visual parity check: drives the original prototype (vite, :5173) and the Next.js app
// (:3000) through the same screens and pixel-diffs the screenshots.
//
//   npm run prototype &  npm run dev &  npm run test:visual
//
// Reduced motion is emulated so both settle on the same frame. Screens whose design
// intentionally changed in this phase (and why) are listed in EXPECTED_DIFF; they are
// still captured so the change can be reviewed in tests/visual/__output__.
import { chromium } from '@playwright/test';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PROTO = process.env.PROTO_URL || 'http://localhost:5173';
const APP = process.env.APP_URL || 'http://localhost:3000';
const OUT = join(process.cwd(), 'tests/visual/__output__');
const MAX_DIFF = 0.002; // 0.2% of pixels (font anti-aliasing noise)

// Screens that differ from the prototype by design. Key: state name. Value: why.
const EXPECTED_DIFF = {
  'onboarding-name': 'phase 1: signed out, Get started opens the Google sign-in step (signed in: the @handle field)',
  settings: 'phase 1: the Account section at the top of Settings',
  create: 'phase 1: Create needs an account; signed out it opens the sign-in prompt',
  saved: 'phase 1: boards need an account; signed out they open the sign-in prompt',
};
// The header avatar shows the account (or a person glyph when signed out) instead of
// the prototype's placeholder initials, so it is masked on both sides.
const MASK = 'button[aria-label="Your profile and settings"] > span';
// Tile chips show real publish times ("New", "3d ago") instead of the prototype's
// position-based labels, so they are hidden on both sides.
const HIDE = 'article.uv-card > div:first-child { visibility: hidden !important; }';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Each state starts from a fresh page and returns when the screen has settled.
// `app` is true for the Next.js app, where a cookie can skip the intro.
const STATES = {
  intro: async () => { await wait(600); },
  'onboarding-name': async (p) => { await p.getByRole('button', { name: 'Get started' }).click(); await wait(1200); },
  feed: async (p) => { await enterApp(p); },
  'search-popover': async (p) => { await enterApp(p); await p.getByRole('textbox', { name: 'Search edits, techniques or editors' }).click(); await wait(700); },
  'colour-popover': async (p) => { await enterApp(p); await p.getByRole('button', { name: 'Search by colour' }).click(); await wait(700); },
  'browse-tab': async (p) => { await enterApp(p); await p.getByRole('button', { name: 'Categories' }).first().click(); await wait(600); },
  'filter-dialog': async (p) => { await enterApp(p); await p.getByRole('button', { name: 'Filter' }).click(); await wait(700); },
  detail: async (p) => { await enterApp(p); await p.locator('article a.uv-vid').first().click(); await wait(1400); },
  create: async (p) => { await enterApp(p); await p.getByRole('button', { name: 'Create a new edit' }).click(); await wait(900); },
  saved: async (p) => { await enterApp(p); await dock(p, 'Your boards'); await wait(900); },
  galaxy: async (p) => { await enterApp(p); await dock(p, 'Galaxy view'); await wait(1200); },
  settings: async (p) => { await enterApp(p); await p.getByRole('button', { name: 'Your profile and settings' }).click(); await wait(700); },
  'feed-light': async (p) => { await enterApp(p); await p.getByRole('button', { name: 'Your profile and settings' }).click(); await p.getByRole('radio', { name: 'Light' }).click(); await p.keyboard.press('Escape'); await wait(800); },
};

async function enterApp(p) {
  const skip = p.getByRole('button', { name: 'I’ll explore on my own' }).first();
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await wait(1500); // the prototype's fake feed loading delay is 1100 ms
}
async function dock(p, label) {
  await p.mouse.move(700, 895);
  await wait(500);
  await p.getByRole('button', { name: label }).click();
}

// Fonts load lazily on first use; load the faces the UI uses so both sides settle.
async function loadFonts(page, tries = 3) {
  try { await loadFontsOnce(page); } catch (e) { if (tries <= 1) throw e; await wait(1000); return loadFonts(page, tries - 1); }
}
async function loadFontsOnce(page) {
  await page.evaluate(async () => {
    const faces = ['300 40px Fraunces', 'italic 400 40px Fraunces', '400 40px Fraunces', '400 16px "Uvusta Sans"', '500 16px "Uvusta Sans"', '600 16px "Uvusta Sans"', '400 16px "Inter Tight"', '700 16px "Inter Tight"', '400 16px "Instrument Serif"', 'italic 400 16px "Instrument Serif"', '400 16px "DM Mono"'];
    await Promise.all(faces.map((f) => document.fonts.load(f)));
    await document.fonts.ready;
  });
}

// Google Fonts throttles repeated downloads; every capture opens a fresh context, so
// font responses are cached here and shared across contexts.
const fontCache = new Map();
async function cacheFonts(ctx) {
  await ctx.route((url) => url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com', async (route) => {
    const url = route.request().url();
    let hit = fontCache.get(url);
    if (!hit) {
      const res = await route.fetch();
      hit = { status: res.status(), headers: res.headers(), body: await res.body() };
      if (res.ok()) fontCache.set(url, hit);
    }
    await route.fulfill(hit);
  });
}

async function shoot(browser, base, state, viewport) {
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  await cacheFonts(ctx);
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await loadFonts(page);
  await STATES[state](page);
  await page.evaluate(() => document.fonts.ready);
  // Park the pointer so no hover state (e.g. the 1.06 button lift) leaks into the shot.
  await page.mouse.move(1, 1);
  await wait(300);
  const buf = await page.screenshot({ animations: 'disabled', caret: 'hide', mask: [page.locator(MASK)], maskColor: '#FF00FF', style: HIDE });
  await ctx.close();
  return PNG.sync.read(buf);
}

const only = process.argv.slice(2);
const viewports = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let failed = 0;
for (const [vpName, vp] of Object.entries(viewports)) {
  for (const state of Object.keys(STATES)) {
    if (only.length && !only.includes(state)) continue;
    const name = `${state}.${vpName}`;
    const [a, b] = [await shoot(browser, PROTO, state, vp), await shoot(browser, APP, state, vp)];
    const diff = new PNG({ width: a.width, height: a.height });
    const n = a.width === b.width && a.height === b.height ? pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 }) : a.width * a.height;
    const ratio = n / (a.width * a.height);
    const expected = EXPECTED_DIFF[state];
    const ok = ratio <= MAX_DIFF || !!expected;
    if (!ok) failed++;
    writeFileSync(join(OUT, name + '.prototype.png'), PNG.sync.write(a));
    writeFileSync(join(OUT, name + '.app.png'), PNG.sync.write(b));
    writeFileSync(join(OUT, name + '.diff.png'), PNG.sync.write(diff));
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(28)} ${(ratio * 100).toFixed(3)}% differ${expected && ratio > MAX_DIFF ? '  (expected: ' + expected + ')' : ''}`);
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
