// Drive a stage and screenshot each discovery moment (freeze + task/done) to check the teaching visuals.
import { chromium } from 'playwright';
const [,, stage = '1', choice = 'null', maxSec = '120', tag = 'm', gentle = ''] = process.argv;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message)); page.on('console', m => { if (m.type() === 'error') logs.push('err ' + m.text().slice(0, 160)); });
await page.goto('http://localhost:4173/'); await page.waitForTimeout(2500);
await page.evaluate(([s, c]) => window.__game.startStage(+s, JSON.parse(c)), [stage, choice]);
await page.waitForTimeout(4400);
if (gentle) await page.keyboard.down('Shift');
await page.keyboard.down('ArrowUp');
const seen = {}; const t0 = Date.now();
while (Date.now() - t0 < +maxSec * 1000) {
  const st = await page.evaluate(() => { const G = window.__game.G; return { mo: G.mo ? G.mo.def.id + ':' + G.mo.phase + (G.mo.phase === 'step' ? G.mo.i : '') : '', ended: G.ended, x: G.jeep.x.toFixed(0), found: [...G.found].join(',') }; });
  if (st.mo) {
    const [id, ph] = st.mo.split(':');
    if (!seen[st.mo]) {
      seen[st.mo] = 1; logs.push(`x=${st.x} ${st.mo}`);
      await page.waitForTimeout(ph.startsWith('step') ? 1300 : 900);
      await page.screenshot({ path: `/home/claude/shots/${tag}_${stage}_${id}_${ph}.png` });
      // In coast moment: release gas so the task can be done.
      if (id === 'push' && ph === 'task') { await page.keyboard.up('ArrowUp'); await page.waitForTimeout(1200); await page.keyboard.down('ArrowUp'); }
      if (id === 'coast' && ph === 'task') await page.keyboard.up('ArrowUp');
      if (id === 'sliding' && ph === 'task') { await page.keyboard.up('ArrowUp'); await page.waitForTimeout(600); await page.keyboard.down('Shift'); await page.keyboard.down('ArrowUp'); }
      if (id === 'ice' && ph === 'task') await page.keyboard.press('Space');
    }
  } else if (seen['coast:task'] && !seen.regas) { seen.regas = 1; await page.keyboard.down('ArrowUp'); }
  if (st.ended) { logs.push('ended at x=' + st.x + ' found=' + st.found); await page.waitForTimeout(3500); await page.screenshot({ path: `/home/claude/shots/${tag}_${stage}_end.png` }); break; }
  await page.waitForTimeout(150);
}
console.log(logs.join('\n')); await browser.close();
