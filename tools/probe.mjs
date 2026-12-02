import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto('http://localhost:4173/'); await page.waitForTimeout(2000);
await page.evaluate(() => window.__game.startStage(1, null));
for (let i = 0; i < 14; i++) {
  if (i === 5) await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(500);
  console.log(await page.evaluate(() => { const G = window.__game.G; const J = G.jeep; return `t=${G.t.toFixed(1)} locked=${G.locked.toFixed(1)} thr=${G.throttle.toFixed(2)} x=${J.x.toFixed(2)} v=${(J.speed||0).toFixed(2)} fps-ish`; }));
}
await browser.close();
