// Concept map: one page shaped like the NCERT chapter's concept map. Each box turns green
// when the child observes it in an experiment, and shows their own number from that moment.
import tween from './tween.js';

export const BIG_Q = {
  1: { q: 'What pushes a jeep forward?', a: 'Friction from the road. The tyre pushes the road back, the road pushes the tyre forward, and friction always opposes the sliding between them.' },
  2: { q: 'Why do tyres slip on a wet, muddy road?', a: 'Friction depends on the surfaces. Water and clay fill the tiny bumps, so smooth tyres slide; treads dig in and grip.' },
  3: { q: 'Why does a spinning wheel push you less?', a: 'Static friction (gripping) is bigger than sliding friction. Once the tyre slides, the push drops, so start gently.' },
  4: { q: 'Does pressing surfaces together harder change friction?', a: 'The harder two surfaces are pressed together, the bigger the friction. Sandbags press the driving tyres down harder.' },
  5: { q: 'Is friction a friend or an enemy?', a: 'Both. We increase it for grip (treads, chains, sand) and reduce it where it wastes fuel as heat (grease, ball bearings).' },
};

// Concept map: branch -> the observations that open it.
export const BRANCHES = [
  { id: 'what', title: 'What friction is', text: 'A force between two surfaces that opposes their sliding.', from: ['push', 'coast'], pos: [18, 20] },
  { id: 'why', title: 'Why it happens', text: 'Tiny bumps on both surfaces lock into each other.', from: ['push', 'mud'], pos: [50, 9] },
  { id: 'surface', title: 'Depends on surfaces', text: 'Rough surfaces grip more; smooth, wet or oily ones grip less.', from: ['oil', 'mud', 'wetclimb', 'lab_pull'], pos: [82, 20] },
  { id: 'pressed', title: 'Depends on pressing', text: 'Pressed harder together, the friction is bigger.', from: ['pressed', 'snowclimb'], pos: [86, 55] },
  { id: 'types', title: 'Static > sliding', text: 'Gripping (static) friction is bigger than sliding friction.', from: ['static', 'sliding', 'lab_pull'], pos: [14, 55] },
  { id: 'more', title: 'Increasing friction', text: 'Treads, chains and sand add bumps for grip.', from: ['wetclimb', 'chains', 'ice'], pos: [14, 84] },
  { id: 'less', title: 'Reducing friction', text: 'Oil, grease, wheels and ball bearings cut friction.', from: ['bearing', 'lab_roll', 'lab_oil'], pos: [38, 88] },
  { id: 'fluid', title: 'Fluid friction', text: 'Water and air push back on moving things. Pointed shapes slip through.', from: ['lab_water'], pos: [62, 88] },
  { id: 'evil', title: 'A necessary evil', text: 'Friction gives grip but also wears parts and wastes energy as heat.', from: ['bearing', 'coast'], pos: [86, 84] },
];

export function renderNotebook(root, found, foundText, total) {
  const has = b => b.from.some(id => found.has(id));
  const n = found.size;
  root.innerHTML = `
    <div class="nb-head"><h2>Concept map: friction</h2><span class="nb-count">${n} of ${total} observed</span></div>
    <div class="nb-map">
      <svg class="nb-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        ${BRANCHES.map(b => `<line x1="50" y1="50" x2="${b.pos[0]}" y2="${b.pos[1]}" class="${has(b) ? 'on' : ''}"/>`).join('')}
      </svg>
      <div class="nb-core">Friction</div>
      ${BRANCHES.map(b => { const got = has(b), ev = b.from.filter(id => found.has(id)).map(id => foundText[id]).filter(Boolean)[0];
        return `<div class="nb-box ${got ? 'got' : ''}" style="left:${b.pos[0]}%;top:${b.pos[1]}%"><b>${b.title}</b>${got ? `<span>${b.text}</span>${ev ? `<em>${ev}</em>` : ''}` : '<span class="nb-q">Not observed yet</span>'}</div>`; }).join('')}
    </div>`;
  tween.from(root.querySelectorAll('.nb-box'), { scale: 0.85, opacity: 0, stagger: 0.05, duration: 0.3, ease: 'back.out(2)' });
}
