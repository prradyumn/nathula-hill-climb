# Friction Hill Climb

Class 8 NCERT *Friction* science simulation. Five experiments, each on its own test road and each set
up as a fair test: read the learning outcome and aim, see what you change, measure and keep the same,
predict and give a reason, then drive the jeep while following the on-screen instructions. Afterwards:
your prediction next to what happened, a results table comparing your drives, the idea, an
"explain your result" step (claim, evidence from your own table, reasoning) and two questions.
There is no story; every screen says what to do next.

Pedagogy notes for reviewers:
- Forces are shown in newtons (N). "Grip limit" is introduced as limiting friction; Key words
  (on the brief and the pause card) defines every term used.
- Stars are for finishing the test, explaining the result and the two questions. The prediction is
  checked against the result but never scored, so there is no reward for guessing "safely".
- Fuel only matters in experiment 5 (friction wasting energy as heat); in 1 to 4 there are no fuel
  cans and fuel does not run down, so only the variable being tested decides the result.
- Experiment 5 changes two things (chains, grease); the results screen warns when both were changed
  between two drives.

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
(`media/` holds an old promo video from the earlier story version; it is not deployed.)

## Folder structure

```
index.html                 the page (all screens)
css/style.css              all styles
js/                        game code (ES modules)
js/vendor/three.module.js  three.js r187 (MIT), vendored
assets/fonts/              Lilita One, Nunito
assets/images/stages/      painted stage backdrops + props atlas
assets/images/garage/      hands-on lab art (crate, slabs, wheel, tank, …)
media/                     old promo video (not deployed)
```

| File | What it does |
| --- | --- |
| `js/main.js` | Flow: experiment list, briefing (aim, steps, predict), drive loop with the instruction bar and nudges, observations, results, quiz, Friction Vision, ghost, performance tiers |
| `js/tween.js` | Small built-in tween engine for UI/SVG animation (replaces GSAP) |
| `js/physics.js` | 2D jeep physics with static/sliding friction per surface and tyre |
| `js/levels.js`, `js/content.js` | The five test roads; each experiment's outcome, aim, fair test (change / measure / keep the same), steps, goal, prediction with reasons, prediction check, results-table column, claim–evidence–reasoning options, quiz (misconception + real-life) and the Key words glossary |
| `js/world.js`, `js/jeep3d.js` | Three.js scene, painted plates, force arrows, Friction Vision, ghost jeep |
| `js/moments.js` | The 12 in-road observation moments |
| `js/lessons.js` | End-of-experiment lessons: one animated idea at a time |
| `js/lab.js` | Hands-on lab: pull test, rollers, oiled wheel, water race |
| `js/tripreport.js` | Post-drive chart of the child's own climb |
| `js/notebook.js` | Concept map of the chapter, filled in by the child's observations |
| `js/assets.js` | Where the stage images are loaded from |
| `serve.py` | Local offline server with caching off (so edits show up immediately) |

## Performance notes

- Nothing renders behind the hands-on lab; menus redraw the 3D backdrop at 20 fps.
- A slow device drops to 1x pixel ratio, then to 30 fps, automatically.
- Static jeep and wheel parts are merged by material (about 77 draw calls per frame).
- Image budget: plates 1024 px wide, lab props WebP q72. Pack is about 2.5 MB; single file about 3.0 MB.
