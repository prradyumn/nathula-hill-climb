# Nathula Hill Climb

Class 8 NCERT *Friction* game. Drive Uncle Dawa's taxi from Gangtok to Nathula Pass; every climb, slip and stop teaches one idea from the chapter.

## Run (works offline)

No install, no build, no internet. It is plain HTML + CSS + JavaScript modules, with three.js kept
locally in `js/vendor/three.module.js`. Serve the folder with any static server and open it:

```
python3 serve.py                 # then open http://localhost:8000 (always serves the latest files)
```

Double-clicking `index.html` (a `file://` page) will not work: browsers block JS modules and WebGL
textures there. Any local server, or an Android WebView with WebViewAssetLoader, is fine.

## Deploy (Vercel or any static host)

The site root is the project root: `index.html` sits at the top and there is no build step.
`vercel.json` tells Vercel exactly that (no install, no build, serve `.`), and `.vercelignore`
keeps `media/` and the dev files out of the upload. Any static host works the same way.

## Folder structure

```
index.html                 the page (all screens)
css/style.css              all styles
js/                        game code (ES modules)
js/vendor/three.module.js  three.js r187 (MIT), vendored
assets/fonts/              Lilita One, Nunito
assets/images/stages/      painted stage backdrops + props atlas
assets/images/garage/      Dawa's garage art (Pema, crate, slabs, …)
assets/images/story/       story sprites and faces
assets/audio/              story narration
media/                     promo video (not deployed)
```

| File | What it does |
| --- | --- |
| `js/main.js` | Game flow: screens, drive loop, discoveries, trip report, quiz, garage, Friction Vision, ghost, performance tiers |
| `js/tween.js` | Small built-in tween engine for UI/SVG animation (replaces GSAP) |
| `js/physics.js` | 2D jeep physics with static/sliding friction per surface and tyre |
| `js/levels.js`, `js/content.js` | The five stages, signs, quiz questions (misconception + real-life) |
| `js/world.js`, `js/jeep3d.js` | Three.js scene, painted plates, force arrows, Friction Vision, ghost jeep |
| `js/moments.js` | The 12 in-road discovery moments |
| `js/lessons.js` | End-of-stage lessons: one animated idea at a time |
| `js/lab.js` | Dawa's garage: pull test, rollers, prayer wheel, water race |
| `js/tripreport.js` | Post-drive chart of the child's own climb |
| `js/story.js`, `js/notebook.js`, `js/simplemap.js` | Story hook, Friction notebook, route map |
| `js/assets.js`, `js/story-assets.js` | Where every image and sound is loaded from |
| `serve.py` | Local offline server with caching off (so edits show up immediately) |

## Performance notes

- Nothing renders behind the story and the garage; menus redraw the 3D backdrop at 20 fps.
- A slow device drops to 1x pixel ratio, then to 30 fps, automatically.
- Static jeep and wheel parts are merged by material (about 77 draw calls per frame).
- Image budget: plates 1024 px wide, lab props WebP q72. Pack is about 2.5 MB; single file about 3.0 MB.
