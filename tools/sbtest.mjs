import { chromium } from 'playwright';
const [,, w = '1280', h = '720', out = 'sb'] = process.argv;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
const logs = []; page.on('console', m => { if (!/GPU stall/.test(m.text())) logs.push(m.type() + ': ' + m.text().slice(0, 200)); }); page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message));
page.on('requestfailed', r => logs.push('REQFAIL ' + r.url().slice(-50) + ' ' + r.failure()?.errorText));
await page.goto('http://localhost:4181/'); await page.waitForTimeout(4000);
const fr = page.frames().find(f => f.url().includes('4180'));
try { await fr.click('#btn-play', { timeout: 4000 }); logs.push('clicked play'); } catch (e) { logs.push('CLICK FAIL ' + e.message.split('\n')[0]); }
await page.waitForTimeout(2000);
logs.push('map visible: ' + await fr.evaluate(() => { const e = document.getElementById('s-map'); return e && !e.hidden && getComputedStyle(e).display !== 'none'; }));
await page.screenshot({ path: `/home/claude/shots/${out}.png` });
console.log([...new Set(logs)].join('\n')); await browser.close();
