# Nathula Hill Climb

Class 8 NCERT *Friction* game. Drive Uncle Dawa's taxi from Gangtok to Nathula Pass; every climb, slip and stop teaches one idea from the chapter.

## Run (works offline)

No install, no build, no internet. It is plain `index.html` + JavaScript modules + CSS, with three.js
kept locally in `lib/three.module.js`. Serve the folder with any static server and open it:

```
python3 serve.py                 # then open http://localhost:8000 (always serves the latest files)
```

Double-clicking `index.html` (a `file://` page) will not work: browsers block JS modules and WebGL
textures there. Any local server, or an Android WebView with WebViewAssetLoader, is fine.

## Where things live

| File | What it does |
| --- | --- |
| `lib/three.module.js` | three.js r187 (MIT), vendored so nothing is fetched from the internet |
| `src/tween.js` | Small built-in tween engine for UI/SVG animation (replaces GSAP) |
| `src/main.js` | Game flow: screens, drive loop, discoveries, trip report, quiz, garage, Friction Vision, ghost, performance tiers |
| `src/physics.js` | 2D jeep physics with static/sliding friction per surface and tyre |
| `src/levels.js`, `src/content.js` | The five stages, signs, quiz questions (misconception + real-life) |
| `src/world.js`, `src/jeep3d.js` | Three.js scene, painted plates, force arrows, Friction Vision, ghost jeep |
| `src/moments.js` | The 12 in-road discovery moments |
| `src/lab.js` | Dawa's garage: pull test, rollers, prayer wheel, water race |
| `src/tripreport.js` | Post-drive chart of the child's own climb |
| `src/story.js`, `src/notebook.js`, `src/simplemap.js` | Story hook, Friction notebook, route map |
| `serve.py` | Local offline server with caching off (so edits show up immediately) |
| `tools/` | Old dev scripts (screenshots, physics tests). Not needed to run the game |

## Performance notes

- Nothing renders behind the story and the garage; menus redraw the 3D backdrop at 20 fps.
- A slow device drops to 1x pixel ratio, then to 30 fps, automatically.
- Static jeep and wheel parts are merged by material (about 77 draw calls per frame).
- Image budget: plates 1024 px wide, lab props WebP q72. Pack is about 2.5 MB; single file about 3.0 MB.
