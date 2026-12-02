import { chromium } from 'playwright';
const [,, mode = 'title', stage = '1', choice = 'null', wait = '6000', out = 'shot'] = process.argv;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const logs = []; page.on('console', m => logs.push(m.type() + ': ' + m.text())); page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message + '\n' + e.stack));
await page.goto('http://localhost:4173/');
await page.waitForTimeout(2500);
if (mode === 'drive') {
  await page.evaluate(([s, c]) => window.__game.startStage(+s, JSON.parse(c)), [stage, choice]);
  await page.waitForTimeout(4600);
  await page.keyboard.down(process.env.SHIFT ? 'Shift' : 'ArrowUp'); if (process.env.SHIFT) await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(+wait);
}
if (mode === 'map') { await page.click('#btn-play'); await page.waitForTimeout(2000); }
if (mode === 'brief') { await page.click('#btn-play'); await page.waitForTimeout(800); await page.evaluate(s => window.__game.openBrief(+s), stage); await page.waitForTimeout(1200); }
await page.screenshot({ path: `/home/claude/shots/${out}.png` });
console.log([...new Set(logs)].slice(0, 12).join('\n'));
await browser.close();
