import { chromium } from 'playwright';
const OUT = '/home/claude/review';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const res = {};
for (const [tag, w, h, touch] of [['phoneL', 812, 375, true], ['375', 375, 812, true], ['1280', 1280, 800, false], ['zoom200', 640, 400, false]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch }); const page = await ctx.newPage(); const R = res[tag] = { blocked: [] };
  const click = async (sel) => { try { await page.click(sel, { timeout: 3000 }); return true; } catch (e) { const m = /<([^>]+)> intercepts/.exec(e.message); R.blocked.push(sel + (m ? ' covered by ' + m[1].slice(0, 70) : ' not clickable: ' + e.message.split('\n')[0].slice(0, 80))); await page.click(sel, { force: true, timeout: 3000 }).catch(() => {}); return false; } };
  await page.goto('http://localhost:4173/'); await page.evaluate(() => localStorage.setItem('nhc-progress', JSON.stringify({ stars: {}, unlocked: 1, found: {}, storySeen: true }))); await page.reload(); await page.waitForTimeout(2500);
  R.lang = await page.evaluate(() => [...document.querySelectorAll('.lang button')].map(b => { const r = b.getBoundingClientRect(); return b.textContent + ':' + Math.round(r.right) + '/' + innerWidth; }));
  await click('#btn-play'); await page.waitForTimeout(1200);
  await page.evaluate(() => window.__game.openBrief(1)); await page.waitForTimeout(900);
  R.briefCard = await page.evaluate(() => { const c = document.querySelector('#s-brief .card'); const g = document.querySelector('#btn-go').getBoundingClientRect(); return { scrolls: c.scrollHeight > c.clientHeight + 2, cardH: c.clientHeight, contentH: c.scrollHeight, goBottom: Math.round(g.bottom), vh: innerHeight }; });
  await click('#predict-choices .choice >> nth=1'); const goOk = await click('#btn-go'); R.goClicked = goOk;
  await page.waitForTimeout(5000);
  // Finish the stage honestly fast: no further discoveries, jeep placed just before the line and driven over it.
  await page.evaluate(() => { const g = window.__game, G = g.G; ['push', 'oil', 'coast'].forEach(i => G.tried.add(i)); G.mo = null; g.world.lens = null; document.getElementById('lens').hidden = true; G.jeep.x = g.world.finishX - 6; G.jeep.y = g.world.terrain.height(G.jeep.x) + 1.1; G.jeep.vx = 8; G.jeep.vy = 0; G.best = G.jeep.x; G.bestT = G.t; });
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(6000); await page.keyboard.up('ArrowUp');
  await page.screenshot({ path: `${OUT}/${tag}_r_explain.png` });
  R.explain = await page.evaluate(() => { const s = document.getElementById('s-explain'), c = s.querySelector('.card'), b = document.getElementById('btn-quiz').getBoundingClientRect(); return { shown: !s.hidden, scrolls: c.scrollHeight > c.clientHeight + 2, quizBottom: Math.round(b.bottom), vh: innerHeight }; });
  await click('#btn-quiz'); await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}/${tag}_r_quiz.png` });
  await click('#qz-answers .answer >> nth=0'); await page.waitForTimeout(400); await click('#btn-qz-next'); await page.waitForTimeout(500);
  await click('#qz-answers .answer >> nth=0'); await page.waitForTimeout(400); await click('#btn-qz-next'); await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/${tag}_r_result.png` });
  R.result = await page.evaluate(() => !document.getElementById('s-result').hidden);
  await ctx.close();
}
console.log(JSON.stringify(res, null, 1)); await browser.close();
