// unslop-anything review pass: screenshots across sizes, dark, 200% zoom, reduced motion; full first-run path.
import { chromium } from 'playwright';
const OUT = '/home/claude/review';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const sizes = [['375', 375, 812], ['768', 768, 1024], ['1280', 1280, 800], ['1920', 1920, 1080], ['phoneL', 812, 375], ['zoom200', 640, 400]];
const report = {};
for (const [tag, w, h] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: tag === '1280' ? 'dark' : 'light', reducedMotion: tag === '768' ? 'reduce' : 'no-preference', hasTouch: tag === '375' || tag === 'phoneL' });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  const t0 = Date.now(); await page.goto('http://localhost:4173/'); await page.waitForTimeout(2500);
  const shot = async (n) => page.screenshot({ path: `${OUT}/${tag}_${n}.png` });
  const overflow = async () => page.evaluate(() => ({ sx: document.documentElement.scrollWidth > innerWidth + 1, sy: document.documentElement.scrollHeight > innerHeight + 1 }));
  const clipped = async (sel) => page.evaluate((sel) => { const out = []; document.querySelectorAll(sel).forEach(e => { const r = e.getBoundingClientRect(); if (e.offsetParent !== null && (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1)) out.push((e.id || e.className || e.tagName) + ' ' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return out; }, sel);
  const R = report[tag] = { errs, blocked: [] };
  const click = async (sel) => { try { await page.click(sel, { timeout: 4000 }); } catch (e) { const m = /<([^>]+)> intercepts/.exec(e.message); R.blocked.push(sel + (m ? ' covered by ' + m[1].slice(0, 60) : ' not clickable')); await page.click(sel, { force: true, timeout: 4000 }).catch(() => {}); } };
  await shot('1title'); R.title = { ov: await overflow(), clip: await clipped('.screen:not([hidden]) button, .screen:not([hidden]) h1') };
  await click('#btn-play'); await page.waitForTimeout(1500); await shot('2map'); R.map = { ov: await overflow(), clip: await clipped('.map-node, #s-map button') };
  await page.evaluate(() => window.__game.openBrief(1)); await page.waitForTimeout(1000); await shot('3brief'); R.brief = { ov: await overflow(), clip: await clipped('#s-brief button, #s-brief h2') };
  await page.evaluate(() => window.__game.startStage(1, JSON.parse('null'))); await page.waitForTimeout(4800);
  await page.keyboard.down('ArrowUp');
  for (let i = 0; i < 40; i++) { const mo = await page.evaluate(() => window.__game.G.mo && window.__game.G.mo.phase); if (mo) break; await page.waitForTimeout(250); }
  await page.waitForTimeout(1200); await shot('4discovery'); R.disc = { clip: await clipped('#lens, #pedal-gas, #pedal-brake, .grip, .chip-stage, #btn-pause') };
  // overlap check: lens card vs grip gauge / pedals / tags
  R.overlap = await page.evaluate(() => { const box = s => { const e = document.querySelector(s); if (!e || e.offsetParent === null) return null; return e.getBoundingClientRect(); };
    const hit = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const L = box('#lens'), out = []; for (const s of ['.grip', '#pedal-gas', '#pedal-brake', '.chip-stage', '.hud-right', '#magnifier']) if (hit(L, box(s))) out.push('lens×' + s);
    document.querySelectorAll('.ftag').forEach(t => { const r = t.getBoundingClientRect(); for (const s of ['#pedal-gas', '#pedal-brake', '.grip', '#lens']) if (hit(r, box(s))) out.push('tag ' + t.textContent + '×' + s); }); return out; });
  // Skip to the task and finish fast: teleport near the finish.
  await page.evaluate(() => { const g = window.__game, G = g.G; G.mo = null; g.world.lens = null; G.jeep.x = g.world.finishX - 3; G.jeep.y = g.world.terrain.height(G.jeep.x) + 1.2; });
  await page.waitForTimeout(5200); await shot('5explain'); R.explain = { ov: await overflow(), clip: await clipped('#s-explain button, #s-explain h2'), scroll: await page.evaluate(() => { const c = document.querySelector('#s-explain .card'); return c ? c.scrollHeight > c.clientHeight + 2 : null; }) };
  await click('#btn-quiz'); await page.waitForTimeout(800); await shot('6quiz');
  await click('#qz-answers .answer >> nth=1'); await page.waitForTimeout(500); await shot('7answered');
  R.quiz = { clip: await clipped('#s-quiz button') };
  ctx.close();
}
// Keyboard walk from the title on desktop.
{ const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const page = await ctx.newPage();
  await page.goto('http://localhost:4173/'); await page.waitForTimeout(2500); const steps = [];
  const cur = () => page.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { el: (e.id || e.className || e.tagName) + '', name: e.getAttribute('aria-label') || e.textContent.trim().slice(0, 30), ring: cs.outlineStyle !== 'none' && cs.outlineWidth !== '0px' || cs.boxShadow !== 'none' }; });
  for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); steps.push(await cur()); }
  await page.keyboard.press('Enter'); await page.waitForTimeout(1200); steps.push({ after: 'Enter on focused', screen: await page.evaluate(() => [...document.querySelectorAll('.screen')].filter(s => !s.hidden).map(s => s.id).join()) });
  for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); steps.push(await cur()); }
  report.keyboard = steps;
  // Accessible names of all buttons.
  report.unnamed = await page.evaluate(() => [...document.querySelectorAll('button, [role=button]')].filter(b => !(b.getAttribute('aria-label') || b.textContent.trim() || b.getAttribute('title'))).map(b => b.id || b.className));
  ctx.close(); }
console.log(JSON.stringify(report, null, 1)); await browser.close();
