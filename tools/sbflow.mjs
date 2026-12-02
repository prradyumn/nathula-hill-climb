// Full flow inside the emulated sandbox: Play -> map -> stage 1 brief -> answer -> drive.
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
const logs = []; page.on('console', m => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) logs.push('err: ' + m.text().slice(0, 160)); }); page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message));
await page.goto('http://localhost:4181/'); await page.waitForTimeout(4000);
const fr = page.frames().find(f => f.url().includes('4180'));
await fr.click('#btn-play'); await page.waitForTimeout(1500); if (await fr.isVisible('#st-skip')) { await fr.click('#st-skip'); await page.waitForTimeout(1200); }
await fr.click('.map-node.next', { force: true }); await page.waitForTimeout(1200);
await page.screenshot({ path: '/home/claude/shots/sbf_brief.png' });
const opts = await fr.$$('#s-brief button, #s-brief [role=radio], #s-brief .opt');
logs.push('brief buttons: ' + opts.length);
const opt = await fr.$('#predict-choices .choice'); if (opt) await opt.click(); await page.waitForTimeout(400);
const go = await fr.$('#btn-go'); logs.push('go disabled: ' + await go.evaluate(b => b.disabled)); await go.click(); await page.waitForTimeout(5500);
const box = await fr.$('#gas, .gas, [data-pedal=gas]'); logs.push('gas found: ' + !!box);
await page.keyboard.down('ArrowUp'); await page.waitForTimeout(3500);
await page.screenshot({ path: '/home/claude/shots/sbf_drive.png' });
console.log(logs.join('\n')); await browser.close();
