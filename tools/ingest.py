"""Turn raw ChatGPT/Ludo downloads into game-ready assets.
Input folder: raw files named nathula_s{N}_far.png, nathula_s{N}_mid.png, nathula_map.png,
nathula_prop_{name}.(png|webp). Output: src/img/gen/*.webp, a packed props atlas and src/assets.js."""
import sys, os, json, glob, re
from PIL import Image
SRC = sys.argv[1]; OUT = 'src/img/gen'; os.makedirs(OUT, exist_ok=True)
man = {'bg': {}}
def save(im, name, q=74):
    p = f'{OUT}/{name}.webp'; im.save(p, 'WEBP', quality=q, method=6, alpha_quality=88); return p
for f in sorted(glob.glob(f'{SRC}/nathula_*')):
    b = os.path.basename(f); m = re.match(r'nathula_s(\d)_(far|mid)\.', b)
    if m:
        st, kind = m.groups(); im = Image.open(f).convert('RGBA' if kind == 'mid' else 'RGB')
        w = 1600 if kind == 'far' else 1280; im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        if kind == 'mid':  # keep only the lower hills: trim fully transparent rows at the top
            bbox = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
            if bbox: im = im.crop((0, max(0, bbox[1] - 4), w, im.height))
        man['bg'].setdefault(st, {})[kind] = save(im, f's{st}_{kind}', 70 if kind == 'far' else 66)
    elif b.startswith('nathula_map'):
        im = Image.open(f).convert('RGB'); im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS); man['map'] = save(im, 'map', 70)
# Props atlas
HEIGHTS = {'pine': 380, 'pine_dark': 340, 'rhodo': 260, 'bamboo': 360, 'fir_snow': 360, 'chorten': 260, 'gompa': 360, 'teastall': 260, 'house': 300, 'house_green': 280,
           'rock': 140, 'rock_snow': 150, 'sign': 220, 'yak': 200, 'monal': 140, 'waterfall': 300, 'fuel': 120, 'sandbag': 100, 'grease': 120, 'sandsack': 120,
           'barrier': 160, 'flagman': 260, 'debris': 160, 'arch': 380, 'tyre_smooth': 140, 'tyre_tread': 140, 'tyre_chain': 140, 'grass': 70, 'cloud': 140}
props = []
for f in sorted(glob.glob(f'{SRC}/nathula_prop_*')):
    name = re.sub(r'^nathula_prop_|\.(png|webp)$', '', os.path.basename(f))
    im = Image.open(f).convert('RGBA'); bb = im.getchannel('A').point(lambda a: 255 if a > 10 else 0).getbbox()
    if bb: im = im.crop(bb)
    h = HEIGHTS.get(name, 220); im = im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS); props.append((name, im))
if props:
    W, PAD = 2048, 4; props.sort(key=lambda p: -p[1].height); x = y = PAD; sh = 0; frames = {}
    for name, im in props:
        if x + im.width + PAD > W: x = PAD; y += sh + PAD; sh = 0
        frames[name] = {'x': x, 'y': y, 'w': im.width, 'h': im.height}; x += im.width + PAD; sh = max(sh, im.height)
    H = 1 << (y + sh + PAD - 1).bit_length(); atlas = Image.new('RGBA', (W, H))
    for name, im in props: fr = frames[name]; atlas.paste(im, (fr['x'], fr['y']))
    man['atlas'] = save(atlas, 'props', 76); man['atlasJson'] = {'w': W, 'h': H, 'frames': frames}
# Write the manifest as ES module imports so Vite bundles/hashes them.
imports = []
def ref(path):
    k = f'a{len(imports)}'; imports.append(f"import {k} from './{os.path.relpath(path, 'src')}';"); return k
bg = '{' + ', '.join(f"{st}: {{" + ', '.join(f"{kind}: {ref(p)}" for kind, p in v.items()) + '}' for st, v in man['bg'].items()) + '}'
body = ['export const ASSETS = {', f'  bg: {bg},']
if 'map' in man: body.append(f"  map: {ref(man['map'])},")
if 'atlas' in man: body += [f"  atlas: {ref(man['atlas'])},", f"  atlasJson: {json.dumps(man['atlasJson'])},"]
body.append('};')
open('src/assets.js', 'w').write('\n'.join(imports + body) + '\n')
print(json.dumps({k: (v if k != 'atlasJson' else len(v['frames'])) for k, v in man.items()}, indent=1))
