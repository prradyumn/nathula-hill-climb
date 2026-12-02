// Renders the vector sprites to PNG with Chromium, shelf-packs them into one
// atlas, and writes src/img/atlas.webp + src/atlas.json.
import { chromium } from 'playwright';
import { SPRITES } from './sprites.mjs';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const PAD = 4, W = 1024;
const sorted = [...SPRITES].sort((a, b) => b[2] - a[2]);
let x = PAD, y = PAD, shelfH = 0;
const frames = {};
for (const [name, w, h] of sorted) {
  if (x + w + PAD > W) { x = PAD; y += shelfH + PAD; shelfH = 0; }
  frames[name] = { x, y, w, h };
  x += w + PAD; shelfH = Math.max(shelfH, h);
}
const H = Math.pow(2, Math.ceil(Math.log2(y + shelfH + PAD)));

const svgs = SPRITES.map(([name, w, h, body]) => {
  const f = frames[name];
  return `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:${f.x}px;top:${f.y}px" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
}).join('');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.setContent(`<html><body style="margin:0;background:transparent">${svgs}</body></html>`);
await page.screenshot({ path: 'raw/atlas.png', omitBackground: true, clip: { x: 0, y: 0, width: W, height: H } });
// Contact sheet on a mid-grey for review.
await page.setContent(`<html><body style="margin:0;background:#9aa">${svgs}</body></html>`);
await page.screenshot({ path: 'raw/atlas_preview.png', clip: { x: 0, y: 0, width: W, height: H } });
await browser.close();

execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open('raw/atlas.png').convert('RGBA')
im.save('src/img/atlas.webp', 'WEBP', quality=86, method=6, alpha_quality=90)
`]);
fs.writeFileSync('src/atlas.json', JSON.stringify({ w: W, h: H, frames }));
console.log('atlas', W, H, Object.keys(frames).length, 'sprites', fs.statSync('src/img/atlas.webp').size, 'bytes');
