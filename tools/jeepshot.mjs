import { chromium } from 'playwright';
const [,, stage = '1', choice = 'null', out = 'jeep', zoom = '1'] = process.argv;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message)); page.on('console', m => { if (m.type() === 'error') logs.push(m.text().slice(0, 200)); });
await page.goto('http://localhost:4173/'); await page.waitForTimeout(2500);
await page.evaluate(([s, c]) => window.__game.startStage(+s, JSON.parse(c)), [stage, choice]);
await page.waitForTimeout(5200);
// Freeze on a close 3/4 view of the jeep.
await page.evaluate((z) => { const w = window.__game.world, G = window.__game.G; w.camOverride = z; }, +zoom);
await page.keyboard.down('ArrowUp'); await page.waitForTimeout(1200); await page.keyboard.up('ArrowUp'); await page.waitForTimeout(800);
await page.screenshot({ path: `/home/claude/shots/${out}.png` });
console.log(logs.join('\n')); await browser.close();
