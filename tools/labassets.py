# Trim, resize and convert the Ludo lab props into src/img/lab (webp, alpha kept).
import sys, os
from PIL import Image
SRC, DST = sys.argv[1], sys.argv[2]
PICK = {  # name: (source, max long side)
  'crate': ('crate', 420), 'balance': ('balance', 520), 'slab_tarmac': ('slab_e', 900), 'slab_gravel': ('slab_d', 900), 'slab_ice': ('slab_b', 900),
  'wheel': ('wheel', 520), 'oilcan': ('oilcan', 300), 'board': ('board', 260), 'ball': ('ball', 220), 'teardrop': ('teardrop', 300),
  'pema_proud': ('pema_proud', 560), 'pema_thinking': ('pema_thinking', 560), 'pema_worried': ('pema_worried', 560),
}
for out, (src, mx) in PICK.items():
  p = os.path.join(SRC, src + '.webp')
  if not os.path.exists(p): print('missing', src); continue
  im = Image.open(p).convert('RGBA'); im = im.crop(im.getchannel('A').getbbox())
  s = min(1, mx / max(im.size)); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
  im.save(os.path.join(DST, out + '.webp'), 'WEBP', quality=82, method=6); print(out, im.size)
# Head crops of Pema for the reaction bubble (top ~32% of the trimmed figure, square).
for k in ['proud', 'thinking', 'worried']:
  im = Image.open(os.path.join(DST, 'pema_' + k + '.webp'))
  a = im.getchannel('A'); w, h = im.size
  top = a.getbbox()[1]; hh = int(h * 0.30)
  # centre on the head: columns with alpha in the top band
  band = a.crop((0, top, w, top + int(hh * 0.6))).getbbox(); cx = (band[0] + band[2]) // 2
  side = int(hh * 1.05); box = (max(0, cx - side // 2), max(0, top - 6), max(0, cx - side // 2) + side, max(0, top - 6) + side)
  f = im.crop(box).resize((220, 220), Image.LANCZOS); f.save(os.path.join(DST, 'face_' + k + '.webp'), 'WEBP', quality=85); print('face', k, box)
