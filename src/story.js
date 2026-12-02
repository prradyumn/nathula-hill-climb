// Three-slide story hook, built from Ludo sprites/spritesheets, the painted map and SVG.
// No video: each slide is a few layered images animated with src/tween.js, so it costs almost nothing to load.
import tween from './tween.js';
import { STORY } from './story-assets.js';
import { simpleMapSvg, STOPS } from './simplemap.js';

const LINES = [
  { place: 'Gangtok · 7 am', text: 'Pema and Uncle Dawa must take medicine to the health post near Nathula.' },
  { place: 'The mountain road', text: 'The road is steep, wet and icy. One force decides every climb: friction.' },
  { place: 'Your mission', text: 'Discover how friction works, fill your notebook, and beat the snow!' },
];

// A character spritesheet (grid of frames) on a div. Characters rest on one frame; they only
// gesture while their own line is on screen, at a calm pace, then settle again.
function sheet(el, s, rest = 0) {
  if (!s) return { talk() {}, stop() {} };
  el.style.backgroundImage = `url(${s.url})`; el.style.backgroundSize = `${s.cols * 100}% ${s.rows * 100}%`;
  el.style.aspectRatio = `${s.fw} / ${s.fh}`;
  const show = f => { const c = f % s.cols, r = Math.floor(f / s.cols); el.style.backgroundPosition = `${s.cols > 1 ? c / (s.cols - 1) * 100 : 0}% ${s.rows > 1 ? r / (s.rows - 1) * 100 : 0}%`; };
  let timer = 0; show(rest);
  return {
    // Play the given frames at fps for `secs` seconds (looping), then hold the rest frame.
    talk(seq, fps, secs) {
      clearTimeout(timer); el.classList.add('talk'); let k = 0; const end = performance.now() + secs * 1000;
      const step = () => { if (performance.now() > end) { show(rest); el.classList.remove('talk'); return; } show(seq[k++ % seq.length]); timer = setTimeout(step, 1000 / fps); };
      step();
    },
    stop() { clearTimeout(timer); },
  };
}

// Low-poly mountain range as SVG triangles: each peak has a lit face and a shaded face, with snow on tall peaks.
function range(seed, base, lo, hi, lit, shade, snowLine = -1) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let out = `<rect x="-60" y="${base}" width="1720" height="${900 - base}" fill="${shade}"/>`, x = -60, vy = base - lo * 0.4;
  while (x < 1660) {
    const w = 140 + rnd() * 160, px = x + w * (0.35 + rnd() * 0.3), py = base - lo - rnd() * (hi - lo), nx = x + w, ny = base - lo * (0.2 + rnd() * 0.5);
    // Shaded silhouette, then the sunlit face cut diagonally from the left valley to a foot just past the peak.
    const fx = px + (nx - px) * (0.12 + rnd() * 0.2), mx = x + (px - x) * 0.55, my = vy + (py - vy) * 0.55 + 18;
    out += `<path d="M${x} ${vy}L${px} ${py}L${nx} ${ny}L${nx} ${base + 2}L${x} ${base + 2}Z" fill="${shade}"/><path d="M${x} ${vy}L${px} ${py}L${fx} ${base + 2}L${x + (fx - x) * 0.3} ${base + 2}Z" fill="${lit}"/><path d="M${x} ${vy}L${mx} ${my}L${x + (fx - x) * 0.3} ${base + 2}Z" fill="${shade}" opacity=".35"/>`;
    if (snowLine > 0 && py < snowLine) { const t = 0.28; out += `<path d="M${px} ${py}L${px + (x - px) * t} ${py + (vy - py) * t}L${px} ${py + (base - py) * t * 0.55}L${px + (nx - px) * t} ${py + (ny - py) * t}Z" fill="#f7fbff"/><path d="M${px} ${py}L${px} ${py + (base - py) * t * 0.55}L${px + (nx - px) * t} ${py + (ny - py) * t}Z" fill="#dfe8f2"/>`; }
    x = nx; vy = ny;
  }
  return out;
}

// Dialogue box: speaker portrait + name + line, with a tail that points at the speaker.
function dlg(who, name, text, cls) {
  return `<div class="dlg ${cls}" data-who="${who}"><img class="dlg-face" alt="" src="${(STORY.faces || {})[who] || ''}"><div class="dlg-body"><b class="dlg-name">${name}</b><p>${text}</p></div><i class="dlg-tail"></i></div>`;
}
// Atlas sprite as a % background so it scales with the stage.
function atlasCss(atlas, name) {
  const A = atlas && atlas.json, f = A && A.frames[name]; if (!f) return '';
  return `background-image:url(${atlas.url});background-size:${A.w / f.w * 100}% ${A.h / f.h * 100}%;background-position:${f.x / (A.w - f.w) * 100}% ${f.y / (A.h - f.h) * 100}%;aspect-ratio:${f.w}/${f.h};`;
}

export function createStory({ root, mascot, onDone, sound, reduceMotion, plates, atlas }) {
  let ctl = [];
  const $ = s => root.querySelector(s);
  const stage = $('#st-stage'), audio = new Audio(); audio.preload = 'auto';
  let i = -1, stops2 = [], timer = 0, muted = false, tl = null;
  const clear = () => { stops2.forEach(f => f()); stops2 = []; ctl.forEach(c => c.stop()); ctl = []; if (tl) tl.kill(); clearTimeout(timer); audio.pause(); stage.innerHTML = ''; };
  const D = reduceMotion ? 0.01 : 1;
  // The caption floats over the bottom of the scene; the scene keeps its ground line just above it.
  const cap = root.querySelector('.st-cap');
  const fitCap = () => { const b = parseFloat(getComputedStyle(cap).bottom) || 0; root.style.setProperty('--cap', Math.round(cap.offsetHeight + b + 8) + 'px'); };
  if (window.ResizeObserver) new ResizeObserver(fitCap).observe(cap); addEventListener('resize', fitCap);

  const slides = [
    // 1. Gangtok roadside: Pema and Uncle Dawa stand on the verge with the medicine box; each speaks in turn.
    len => {
      stage.innerHTML = `<div class="st-box s1">
        ${plates && plates.far ? `<img class="pl far" alt="" src="${plates.far}">` : ''}${plates && plates.mid ? `<img class="pl mid" alt="" src="${plates.mid}">` : ''}
        <div class="prop house" style="${atlasCss(atlas, 'house')}"></div><div class="prop stall" style="${atlasCss(atlas, 'teastall')}"></div>
        <div class="ground"><i class="verge"></i><i class="kerb"></i><i class="road"></i></div>
        <i class="shadow sp"></i><i class="shadow sd"></i>
        <div class="st-char pema"></div><img class="st-boxprop" alt="" src="${STORY.medbox || ''}"><div class="st-char dawa"></div>
        ${dlg('dawa', 'Uncle Dawa', 'This medicine must reach the health post near Nathula today.', 'd-dawa')}
        ${dlg('pema', 'Pema', 'Then let’s go before the snow comes!', 'd-pema')}
      </div>`;
      // Dawa speaks first, Pema answers about halfway through the narration. Each gestures only during their own line.
      const pema = sheet($('.pema'), STORY.pema, 0), dawa = sheet($('.dawa'), STORY.dawa, 0); ctl.push(pema, dawa);
      const tP = Math.max(4.2, len * 0.5), still = reduceMotion;
      tl = tween.timeline()
        .call(() => { if (!still) dawa.talk([1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2], 5, Math.min(4, tP - 1.4)); }, null, 1.0)
        .call(() => { if (!still) pema.talk([0, 1, 2, 3, 4, 5, 6, 7], 6, 2.8); }, null, tP + 0.2)
        .from('.s1 .pl', { scale: 1.06, duration: 3 * D, ease: 'sine.out' })
        .from(['.st-char.pema', '.st-char.dawa', '.st-boxprop', '.shadow'], { y: 12, opacity: 0, stagger: 0.12, duration: 0.5 * D, ease: 'power2.out' }, 0.1)
        .from('.d-dawa', { y: 10, opacity: 0, scale: 0.92, duration: 0.35 * D, ease: 'back.out(2)' }, 0.9)
        .to('.d-dawa', { opacity: 0.55, duration: 0.3 }, tP)
        .from('.d-pema', { y: 10, opacity: 0, scale: 0.92, duration: 0.35 * D, ease: 'back.out(2)' }, tP);
    },
    // 2. Tashi the bird stands on the hill road and points at the one force that decides every climb.
    () => {
      stage.innerHTML = `<div class="st-box s2">
        <svg class="st-ranges" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <g class="r-far">${range(7, 560, 120, 300, '#a9bfd8', '#90a9c6', 340)}</g>
          <g class="r-mid">${range(31, 640, 60, 170, '#86a77e', '#6e9068')}</g>
          <g class="r-near">${range(97, 730, 30, 90, '#a2b072', '#8c9b5f')}</g>
        </svg>
        <div class="ground g2"><i class="verge"></i></div>
        <i class="shadow st"></i><img class="st-mascot" alt="" src="${mascot}">
        <svg class="st-info" viewBox="0 0 520 300" aria-hidden="true">
          <defs>
            <linearGradient id="si-earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdb68b"/><stop offset=".5" stop-color="#b9a074"/></linearGradient>
            <linearGradient id="si-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6069"/><stop offset="1" stop-color="#3c4047"/></linearGradient>
            <radialGradient id="si-tyre" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#3a3e45"/><stop offset="1" stop-color="#16181c"/></radialGradient>
            <clipPath id="zc"><circle cx="352" cy="56" r="44"/></clipPath>
          </defs>
          <!-- The hill: an earth bank with the road on top, rising out of the ground (12.4° slope). -->
          <g class="hill">
            <path d="M-600 395 L900 65 L900 470 L-600 470Z" fill="url(#si-earth)"/>
            <path d="M-600 395 L900 65 L900 85 L-600 415Z" fill="url(#si-road)"/>
            <path d="M-600 395 L900 65" stroke="#9aa1ab" stroke-width="2.5"/>
            <path d="M-600 405 L900 75" stroke="#f2c230" stroke-width="3" stroke-dasharray="22 16"/>
          </g>
          <!-- Everything below is drawn along the slope: x runs uphill, y = 0 is the road surface at the contact patch. -->
          <g transform="translate(250 208) rotate(-12.4)">
            <g class="tyre-move"><g transform="translate(0 -58)"><g class="spin">
              <circle r="58" fill="url(#si-tyre)"/>
              ${Array.from({ length: 16 }, (_, k) => `<rect x="-6.5" y="-62" width="13" height="10" rx="3" fill="#121418" transform="rotate(${k * 22.5})"/>`).join('')}
              <circle r="35" fill="#efe4cc"/><circle r="27" fill="#c63f2c"/><circle r="27" fill="none" stroke="#8f2a1f" stroke-width="3"/>
              ${Array.from({ length: 5 }, (_, k) => `<circle r="3.2" fill="#8f2a1f" cx="${(Math.cos(k * 1.2566) * 18).toFixed(1)}" cy="${(Math.sin(k * 1.2566) * 18).toFixed(1)}"/>`).join('')}
              <circle r="9" fill="#dfe4ea"/>
              <path d="M-40 -30 A50 50 0 0 1 -6 -50" stroke="rgba(255,255,255,.22)" stroke-width="5" fill="none" stroke-linecap="round"/>
            </g></g>
            <ellipse class="patch" cx="0" cy="0" rx="13" ry="4" fill="#ffd23f" opacity=".9"/></g>
            <!-- Gravity's pull down the slope, from the hub. -->
            <g class="pull">
              <g class="pull-a"><path d="M-4 -58 L-126 -58" stroke="#fff" stroke-width="20" stroke-linecap="round"/><path d="M-120 -74 L-156 -58 L-120 -42Z" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>
                <path d="M-4 -58 L-126 -58" stroke="#8b5cf6" stroke-width="12" stroke-linecap="round"/><path d="M-120 -74 L-156 -58 L-120 -42Z" fill="#8b5cf6"/></g>
              <text class="lab halo pull-t" x="-72" y="-110" text-anchor="end" fill="#5b3fb0">Gravity</text><text class="lab halo pull-t" x="-72" y="-86" text-anchor="end" fill="#5b3fb0">pulls back</text>
            </g>
            <!-- Friction: the road pushes the tyre up the slope, along the surface at the contact patch. -->
            <g class="grip">
              <g class="grip-a"><path d="M2 -6 L138 -6" stroke="#fff" stroke-width="22" stroke-linecap="round"/><path d="M132 -24 L172 -6 L132 12Z" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>
                <path d="M2 -6 L138 -6" stroke="#16b364" stroke-width="14" stroke-linecap="round"/><path d="M132 -24 L172 -6 L132 12Z" fill="#16b364"/></g>
              <text class="lab big halo grip-t" x="80" y="-30" fill="#127a48">Friction</text>
            </g>
          </g>
          <!-- Zoom: tiny bumps on the tyre and the road lock together. -->
          <g class="zoom">
            <path d="M250 206 L322 96" stroke="#1e2a3a" stroke-width="2.5" stroke-dasharray="3 6" stroke-linecap="round"/>
            <circle cx="352" cy="56" r="48" fill="#fffdf8" stroke="#1e2a3a" stroke-width="3"/>
            <g clip-path="url(#zc)">
              <path d="M296 8 H410 V50 ${Array.from({ length: 9 }, (_, k) => `L${403 - k * 14} 64 L${396 - k * 14} 50`).join(' ')} L296 50Z" fill="#2b2e33"/>
              <path d="M296 108 V70 ${Array.from({ length: 9 }, (_, k) => `L${296 + k * 14} 56 L${303 + k * 14} 70`).join(' ')} L410 70 V108Z" fill="#8a909a"/>
              <text x="352" y="34" text-anchor="middle" class="zx">TYRE</text><text x="352" y="90" text-anchor="middle" class="zx">ROAD</text>
            </g>
            <rect x="380" y="6" width="38" height="18" rx="6" fill="#1e2a3a"/><text x="399" y="19.5" text-anchor="middle" class="zx">×1000</text>
            <text x="408" y="62" class="lab sm halo" fill="#1e2a3a">Bumps</text><text x="408" y="80" class="lab sm halo" fill="#1e2a3a">lock together</text>
          </g>
        </svg>
        ${dlg('tashi', 'Tashi', 'Watch for friction on every climb, every stop and every slip.', 'd-tashi')}
      </div>`;
      tl = tween.timeline()
        .from('.st-ranges g', { y: 40, opacity: 0, stagger: 0.12, duration: 0.9 * D, ease: 'power2.out' }, 0)
        .from(['.st-mascot', '.shadow.st'], { y: 14, opacity: 0, duration: 0.5 * D, ease: 'back.out(1.6)' })
        .from('.st-info .hill', { opacity: 0, duration: 0.4 * D })
        .from('.st-info .tyre-move', { x: -190, opacity: 0, duration: 1.0 * D, ease: 'power2.out' }, '<')
        .from('.st-info .spin', { rotation: -280, transformOrigin: '50% 50%', duration: 1.0 * D, ease: 'power2.out' }, '<')
        .from('.st-info .pull-a', { scaleX: 0, transformOrigin: '100% 50%', duration: 0.5 * D, ease: 'power2.out' }, '+=0.2')
        .from('.st-info .pull-t', { opacity: 0, duration: 0.3 * D }, '<+=0.2')
        .from('.st-info .grip-a', { scaleX: 0, transformOrigin: '0% 50%', duration: 0.6 * D, ease: 'back.out(1.6)' }, '+=0.3')
        .from('.st-info .grip-t', { opacity: 0, y: 8, duration: 0.35 * D }, '<+=0.25')
        .from('.st-info .zoom', { opacity: 0, scale: 0.6, transformOrigin: '50% 50%', duration: 0.5 * D, ease: 'back.out(2)' }, '+=0.3')
        .from('.d-tashi', { y: 10, opacity: 0, scale: 0.92, duration: 0.35 * D, ease: 'back.out(2)' }, 0.5);
    },
    // 3. A simple side-view of the climb: Gangtok to Nathula, five stops, snow rolling in, an empty notebook.
    () => {
      stage.innerHTML = `<div class="st-box s3">
        <div class="st-map"><svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          ${simpleMapSvg({ labels: true, snow: true })}
          <circle class="dot" r="12" fill="#c63f2c" stroke="#fff" stroke-width="4" cx="${STOPS[0][0]}" cy="${STOPS[0][1] - 32}"/>
        </svg></div>
        <div class="st-book"><b>Friction notebook</b><span class="cnt">0 of 12 discovered</span><div class="slots">${'<i></i>'.repeat(12)}</div></div></div>`;
      tl = tween.timeline()
        .from('.st-map', { opacity: 0, duration: 0.6 * D })
        .from('.sm-stop', { scale: 0, opacity: 0, stagger: 0.25, duration: 0.35 * D, ease: 'back.out(3)', transformOrigin: 'center' }, 0.2);
      STOPS.slice(1).forEach((p, k) => tl.to('.dot', { attr: { cx: p[0], cy: p[1] - 32 }, duration: 0.55 * D, ease: 'power2.inOut' }, 1.0 + k * 0.6));
      tl.from('.snow ellipse', { x: 220, opacity: 0, stagger: 0.1, duration: 1.4 * D, ease: 'power2.out' }, 2.2)
        .from('.st-book', { x: -40, opacity: 0, duration: 0.5 * D, ease: 'back.out(2)' }, 2.6)
        .from('.st-book .slots i', { scale: 0, stagger: 0.05, duration: 0.25 * D, ease: 'back.out(3)' }, '>-0.1');
    },
  ];

  // The story plays itself: each slide lasts as long as its narration (plus a breath), the dots fill
  // up in time, then it moves on. A safety timer keeps it going even if the audio stalls or is blocked.
  let safety = 0, advance = () => {};
  function go(n) {
    clear(); clearTimeout(safety); i = n;
    root.dataset.slide = n;
    if (i >= slides.length) return finish();
    const src = STORY.audio && STORY.audio[i], voiced = !!(src && !muted);
    const quiet = Math.max(6.5, LINES[i].text.split(' ').length * 0.48), len = voiced ? (STORY.dur || [])[i] || 10 : quiet;
    slides[i](len);
    $('#st-place').textContent = LINES[i].place; $('#st-text').textContent = LINES[i].text;
    tween.fromTo(['#st-place', '#st-text'], { y: 10, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.4 });
    [...$('#st-dots').children].forEach((d, k) => { d.classList.toggle('on', k < i); d.classList.toggle('now', k === i); const f = d.firstChild; f.style.transition = 'none'; f.style.width = k < i ? '100%' : '0%'; });
    const fill = $('#st-dots').children[i].firstChild; void fill.offsetWidth; fill.style.transition = `width ${len + 1.4}s linear`; fill.style.width = '100%';
    const me = n; advance = () => { if (i === me) go(me + 1); };
    safety = setTimeout(advance, (len + 4) * 1000);
    if (voiced) {
      audio.src = src; audio.currentTime = 0;
      audio.onended = () => { timer = setTimeout(advance, 1400); };
      audio.play().catch(() => { clearTimeout(safety); timer = setTimeout(advance, quiet * 1000); });
    } else timer = setTimeout(advance, len * 1000 + 600);
  }
  function finish() { clear(); clearTimeout(safety); root.hidden = true; onDone && onDone(); }

  $('#st-skip').addEventListener('click', () => { sound && sound.tap(); finish(); });
  $('#st-sound').addEventListener('click', () => { muted = !muted; $('#st-sound').setAttribute('aria-pressed', String(!muted)); $('#st-sound').textContent = muted ? 'Sound off' : 'Sound on';
    if (muted) { audio.pause(); clearTimeout(timer); timer = setTimeout(advance, 4500); } else if (i >= 0 && STORY.audio) { audio.play().catch(() => {}); } });
  $('#st-dots').innerHTML = slides.map(() => '<i><b></b></i>').join('');
  return { play() { root.hidden = false; go(0); }, stop: finish };
}
