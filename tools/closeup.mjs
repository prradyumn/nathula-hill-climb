import { chromium } from 'playwright';
const [,, stage = '1', choice = 'null', out = 'close', views = 'side,front3q,rear3q'] = process.argv;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message));
await page.goto('http://localhost:4173/'); await page.waitForTimeout(2500);
await page.evaluate(([s, c]) => window.__game.startStage(+s, JSON.parse(c)), [stage, choice]);
await page.waitForTimeout(5000);
await page.evaluate(() => { document.querySelectorAll('.screen,#hud').forEach(e => e.style.visibility = 'hidden'); window.__game.world.updateCamera = () => {}; });
const V = { side: [0, 1.0, 9.5], front3q: [6.5, 2.2, 6.5], rear3q: [-6.5, 2.6, 6.0], top: [1, 7, 6] };
for (const v of views.split(',')) {
  await page.evaluate((o) => { const w = window.__game.world, j = w.jeep.position, c = w.camera; c.position.set(j.x + o[0], j.y + o[1], o[2]); c.lookAt(j.x, j.y + 0.2, 0); c.fov = 30; c.updateProjectionMatrix(); }, V[v]);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `/home/claude/shots/${out}_${v}.png` });
}
console.log(logs.join('\n')); await browser.close();
