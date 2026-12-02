import { chromium } from 'playwright';
const [,, w = '600', h = '760', url = 'http://localhost:4173/'] = process.argv;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
const logs = []; page.on('console', m => { if (!/GPU stall/.test(m.text())) logs.push(m.type() + ': ' + m.text()); }); page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message));
page.on('requestfailed', r => logs.push('REQFAIL ' + r.url() + ' ' + r.failure()?.errorText));
await page.goto(url); await page.waitForTimeout(2500);
try { await page.click('#btn-play', { timeout: 4000 }); logs.push('clicked play'); } catch (e) { logs.push('CLICK FAIL ' + e.message.split('\n').slice(0, 6).join(' | ')); }
await page.waitForTimeout(1500);
logs.push('visible screens: ' + await page.evaluate(() => [...document.querySelectorAll('[id^=s-]')].filter(e => !e.hidden && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden').map(e => e.id).join(',')));
await page.screenshot({ path: `/home/claude/shots/pt_${w}x${h}.png` });
console.log(logs.join('\n')); await browser.close();
