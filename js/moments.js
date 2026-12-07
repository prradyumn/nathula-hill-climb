// Discovery moments: the science is met on the road, not read on a card.
// Each moment fires from what is really happening in the physics (a surface change, a slope,
// a wheelspin, a stop). Time slows, the camera zooms in and a spotlight falls on the spot.
// Short steps build the picture one arrow at a time (one idea, about a dozen words per screen),
// then the player DOES something and sees the result. Each maps to NCERT Class 8 "Friction".
//
// step: { title, text(c), spot: 'tyre'|'hub'|'jeep'|'wide', arrows: [...], angle, mag: 'contact'|'bearing', chip(c, m) }
import { SURFACES } from './physics.js';

// Forces in newtons (N), as in the Class 8 textbook and the lab's spring balance. Rounded to 10 N.
const fN = v => (Math.round(Math.abs(v) / 10) * 10).toLocaleString('en-IN') + ' N';
const deg = sl => Math.round(Math.atan(Math.abs(sl)) * 180 / Math.PI);
const kmh = v => Math.round(Math.abs(v) * 3.6);
const mu = (surf, tyre) => SURFACES[surf][tyre];
const slopePull = (J, sl) => J.mass * 9.81 * Math.sin(Math.atan(sl));
const moving = c => Math.abs(c.J.speed) > 0.5;
const gripping = c => c.rw.contact && !(c.rw.slipping && Math.abs(c.rw.vs || 0) > 0.8);
const climbDone = (c, m) => c.J.x > (m.x0 || 0) + 22 && c.W.terrain.slope(c.J.x - 1.3) < 0.12;
const slopeNow = c => c.W.terrain.slope(c.J.x);
const atClosedGate = c => c.gate && c.gate.target === 0 && c.gate.x - c.J.x < 10;

export const MOMENTS = {
  1: [
    {
      id: 'push', ncert: 'Friction acts on both surfaces',
      title: 'What pushes the jeep?',
      when: c => c.G.t - c.G.goT > 1.4 && c.J.speed > 1.2 && c.rw.contact && c.G.throttle > 0.2,
      steps: [
        { title: 'Watch the tyre', text: () => 'The spinning tyre pushes the road backwards.', spot: 'tyre', arrows: ['P'] },
        { title: 'The road pushes back!', text: () => 'The road pushes the tyre forwards. That push is friction.', spot: 'tyre', arrows: ['P', 'F'] },
        { title: 'Zoom in 1000 times', text: () => 'Tiny bumps on the tyre and the road lock together.', spot: 'tyre', arrows: ['F'], mag: 'contact' },
      ],
      task: { text: 'Lift off the gas, then press it hard.', arrows: ['F'], max: 12,
        start: (c, m) => { m.lo = Infinity; m.peak = 0; },
        done: (c, m) => { if (c.G.throttle < 0.4) m.lo = Math.min(m.lo, Math.max(0, c.rw.F)); if (m.lo < Infinity && c.G.throttle > 0.75) m.peak = Math.max(m.peak, c.rw.F); return m.lo < Infinity && m.peak > m.lo + 1200; } },
      found: (c, m) => `Gas off: ${fN(m.lo)}. Hard gas: ${fN(m.peak)}. Push the road harder, it pushes back harder.`,
      hint: 'When the arrows appear, lift off the gas, then press it hard.',
    },
    {
      id: 'oil', ncert: 'Friction depends on the surfaces',
      title: 'Oil on the road!',
      when: c => c.rw.contact && c.rw.surf === 'oil',
      snap: (c, m) => { m.oil = c.rw.Fmax; m.dry = c.rw.N * mu('dry', c.setup.tyre)[0]; },
      steps: [
        { title: 'Oil on the road!', text: () => 'The grey arrow is the grip limit (limiting friction): the most friction the road can give. On oil it is tiny.', spot: 'tyre', arrows: ['L', 'F'], limitDir: 'fwd', chip: (c, m) => `Dry road: ${fN(m.dry)} → Oil: ${fN(m.oil)}` },
        { title: 'Zoom in', text: () => 'Oil fills the tiny bumps. Nothing to grip, so the wheel spins.', spot: 'tyre', arrows: ['L', 'F'], limitDir: 'fwd', mag: 'contact' },
      ],
      task: { text: 'Keep going. Feel the grip come back on dry road.', arrows: ['L', 'F'], limitDir: 'fwd', max: 10,
        done: c => c.rw.surf !== 'oil' && gripping(c) && moving(c) },
      found: (c, m) => `On oil, grip fell to ${Math.round(m.oil / Math.max(1, m.dry) * 100)}% of the dry road.`,
      hint: 'Drive over the oil spill after the first climbs.',
    },
    {
      id: 'coast', ncert: 'Rolling friction and air resistance',
      title: 'Coast to the finish',
      when: c => c.J.x > 300 && c.J.speed > 2.5,
      steps: [
        { title: 'Try this', text: () => 'Let go of the gas. Will the jeep roll on forever?', spot: 'jeep', arrows: [] },
      ],
      task: { text: 'Let go of the gas and coast.', arrows: [], max: 10,
        start: (c, m) => { m.v0 = null; },
        done: (c, m) => { if (c.G.throttle < 0.05) { if (m.v0 === null) m.v0 = c.J.speed; m.v1 = c.J.speed; return m.v0 - c.J.speed > 1.4; } m.v0 = null; return false; } },
      reveal: { arrows: ['R'], spot: 'jeep' },
      found: (c, m) => m.v0 != null ? `No gas: ${kmh(m.v0)} → ${kmh(m.v1)} km/h. Rolling friction and air resistance act against the jeep’s motion.` : 'Friction slowed the jeep as soon as the engine stopped pushing.',
      hint: 'Near the end, let go of the gas and coast.',
    },
  ],
  2: [
    {
      id: 'mud', ncert: 'Rough and smooth surfaces',
      title: 'From tarmac to mud',
      when: c => c.rw.contact && c.rw.surf === 'mud',
      snap: (c, m) => { m.lim = c.rw.Fmax; m.dry = c.rw.N * mu('dry', c.setup.tyre)[0]; },
      steps: [
        { title: 'Mud!', text: () => 'The grey arrow is your grip limit. It just shrank.', spot: 'tyre', arrows: ['L', 'F'], limitDir: 'fwd', chip: (c, m) => `Tarmac: ${fN(m.dry)} → Mud: ${fN(m.lim)}` },
        { title: 'Zoom in', text: c => 'Water and clay fill the bumps. ' + (c.setup.tyre === 'tread' ? 'Your treads still dig in.' : 'Smooth tyres slide over them.'), spot: 'tyre', arrows: ['L', 'F'], limitDir: 'fwd', mag: 'contact' },
      ],
      task: { text: 'Cross the mud: keep the green arrow inside the grey one.', arrows: ['L', 'F'], limitDir: 'fwd', max: 11,
        start: (c, m) => { m.ok = 0; },
        done: (c, m, dt) => { if (moving(c) && gripping(c)) m.ok += dt; return m.ok > 3; } },
      found: (c, m) => `Grip limit on mud: ${fN(m.lim)}, down from ${fN(m.dry)} on tarmac.`,
      hint: 'Reach the first patch of mud.',
    },
    {
      id: 'wetclimb', ncert: 'Treads increase friction',
      title: 'A steep, wet climb',
      when: c => c.rw.contact && c.rw.surf === 'wet' && slopeNow(c) > 0.26,
      snap: (c, m) => { m.pull = slopePull(c.J, slopeNow(c)); m.lim = c.rw.Fmax; m.th = deg(slopeNow(c)); },
      steps: [
        { title: 'A steep climb', text: () => 'Part of the jeep\'s weight pulls it back down the slope.', spot: 'wide', arrows: ['S'], angle: true },
        { title: 'Who wins?', text: c => c.setup.tyre === 'tread' ? 'Treads bite the wet road. Grip limit beats the pull.' : 'Smooth tyres skate on water. Grip limit is smaller than the pull.', spot: 'wide', arrows: ['S', 'L', 'F'], limitDir: 'fwd', angle: true },
      ],
      task: { text: 'Climb to the top.', arrows: ['S', 'L', 'F'], limitDir: 'fwd', angle: true, max: 12,
        start: (c, m) => { m.x0 = c.J.x; },
        done: (c, m) => climbDone(c, m) },
      found: (c, m) => m.lim > m.pull ? `On a ${m.th}° wet slope your treads held ${fN(m.lim)} against a ${fN(m.pull)} pull.` : `Smooth tyres: grip ${fN(m.lim)} was less than the ${fN(m.pull)} pull.`,
      hint: 'Reach the steep wet climb.',
    },
  ],
  3: [
    {
      id: 'static', ncert: 'Static friction',
      title: 'Stopped on a slope',
      when: c => c.gate && c.G.gate === 0 && c.gate.x - c.J.x < 10 && Math.abs(c.J.speed) < 0.3 && c.G.gateWait > 0.4,
      snap: (c, m) => { m.lim = c.rw.Fmax; },
      steps: [
        { title: 'Stopped on a slope', text: () => 'Part of your weight pulls you down the slope. So why don\'t you roll?', spot: 'wide', arrows: ['S'], angle: true },
        { title: 'Static friction', text: () => 'Handbrake on: static friction holds the tyres still, up to the grip limit.', spot: 'tyre', arrows: ['L', 'F'], limitDir: 'fwd', fLabel: 'Static friction' },
      ],
      task: { text: 'Wait for GO, then pull away.', arrows: ['F'], max: 16,
        start: (c, m) => { m.x0 = c.J.x; },
        done: (c, m) => c.J.x > m.x0 + 6 },
      found: (c, m) => `Static friction held you still, with a grip limit of ${fN(m.lim)}.`,
      hint: 'Stop at the first STOP sign.',
    },
    {
      id: 'sliding', ncert: 'Sliding friction is less than static', interrupts: ['static'],
      title: 'Wheelspin!',
      when: c => c.rw.contact && c.rw.surf === 'gravel' && c.rw.slipping && Math.abs(c.rw.vs || 0) > 1 && c.G.throttle > 0.2 && !atClosedGate(c),
      snap: (c, m) => { m.s = c.rw.N * mu('gravel', c.setup.tyre)[0]; m.k = c.rw.N * mu('gravel', c.setup.tyre)[1]; },
      steps: [
        { title: 'Wheelspin!', text: () => 'The tyre is sliding. Look how small friction got.', spot: 'tyre', arrows: ['L', 'F'], limitDir: 'fwd', chip: (c, m) => `Gripping: ${fN(m.s)} → Sliding: ${fN(m.k)}` },
        { title: 'Zoom in', text: () => 'Sliding bumps skip past each other instead of locking.', spot: 'tyre', arrows: ['L', 'F'], limitDir: 'fwd', mag: 'contact' },
      ],
      task: { text: 'Ease off until the green arrow fits inside the grey one.', arrows: ['L', 'F'], limitDir: 'fwd', max: 12,
        start: (c, m) => { m.ok = 0; },
        done: (c, m, dt) => { if (gripping(c) && moving(c)) m.ok += dt; else m.ok = 0; return m.ok > 1.2; } },
      found: (c, m) => `Static ${fN(m.s)} vs sliding ${fN(m.k)}. Sliding friction is ${Math.round((1 - m.k / m.s) * 100)}% smaller.`,
      hint: 'At a STOP sign, pull away with full gas and watch the wheel.',
    },
  ],
  4: [
    {
      id: 'pressed', ncert: 'Pressing harder increases friction',
      title: 'How hard is the tyre pressed?',
      when: c => c.gate && c.G.gate === 0 && c.gate.x - c.J.x < 10 && Math.abs(c.J.speed) < 0.3 && c.G.gateWait > 0.4,
      snap: (c, m) => { m.N = c.rw.N; m.lim = c.rw.Fmax; const x = 500 * 9.81 * mu('snow', c.setup.tyre)[0]; m.other = c.setup.load ? m.lim - x : m.lim + x; },
      steps: [
        { title: 'Pressed onto the snow', text: () => 'The jeep\'s weight presses each tyre down.', spot: 'jeep', arrows: ['N'], bothN: true },
        { title: 'Pressed harder, grips harder', text: c => c.setup.load ? 'Sandbags press the rear tyres harder: bigger grip limit.' : 'The rear tyres drive, but they are pressed lightly.', spot: 'jeep', arrows: ['N', 'L'], limitDir: 'fwd', chip: (c, m) => c.setup.load ? `With sandbags: ${fN(m.lim)} · Without: ${fN(m.other)}` : `Grip now: ${fN(m.lim)} · With sandbags: ${fN(m.other)}` },
      ],
      task: { text: 'Pull away gently: keep the green arrow inside the grey one.', arrows: ['L', 'F'], limitDir: 'fwd', max: 18,
        start: (c, m) => { m.x0 = c.J.x; m.slip = 0; },
        done: (c, m, dt) => { if (!gripping(c)) m.slip += dt; return c.J.x > m.x0 + 8; } },
      found: (c, m) => `Rear tyre pressed with ${fN(m.N)}: grip limit ${fN(m.lim)}.${m.slip > 0.5 ? ' Not enough, you slid.' : ''}`,
      hint: 'Stop at the first STOP sign.',
    },
    {
      id: 'snowclimb', ncert: 'Friction and the force pressing surfaces',
      title: 'Steep snow',
      when: c => c.G.found.has('pressed') && c.rw.contact && slopeNow(c) > 0.15 && c.J.x > (c.W.gates[0] ? c.W.gates[0].x + 14 : 0),
      snap: (c, m) => { m.pull = slopePull(c.J, slopeNow(c)); m.lim = c.rw.Fmax; },
      steps: [
        { title: 'Steep snow', text: c => c.setup.load ? 'Pressed harder, your grip limit beats the slope\'s pull.' : 'Pressed lightly, your grip limit is smaller than the pull.', spot: 'wide', arrows: ['S', 'L', 'F'], limitDir: 'fwd', angle: true },
      ],
      task: { text: 'Climb to the top.', arrows: ['S', 'L', 'F'], limitDir: 'fwd', angle: true, max: 12,
        start: (c, m) => { m.x0 = c.J.x; },
        done: (c, m) => climbDone(c, m) },
      found: (c, m) => `Grip limit ${fN(m.lim)} against a slope pull of ${fN(m.pull)}.`,
      hint: 'Drive up the steep snow after the STOP sign.',
    },
  ],
  5: [
    {
      id: 'bearing', ncert: 'Friction produces heat',
      title: 'Inside the wheel',
      when: c => c.G.t - c.G.goT > 2.5 && c.J.speed > 3,
      steps: [
        { title: 'Inside the wheel', text: () => 'The axle turns inside a bearing. Let\'s zoom in.', spot: 'hub', arrows: [], mag: 'bearing' },
        { title: c => c.setup.greased ? 'Greased: balls roll' : 'Dry: metal rubs', text: c => c.setup.greased ? 'Grease and rolling balls mean little friction, little heat.' : 'Rubbing metal makes friction. It turns fuel into heat.', spot: 'hub', arrows: [], mag: 'bearing' },
      ],
      task: { text: 'Drive on and watch the temperature.', arrows: [], mag: 'bearing', max: 5,
        start: (c, m) => { m.t = 0; m.T = 0; },
        done: (c, m, dt) => { m.t += dt; m.T = Math.max(m.T, 25 + c.rw.heat * 25); return m.t > 4.5; } },
      found: (c, m) => `Bearings reached ${Math.round(m.T)}°C. ${c.setup.greased ? 'Grease kept friction and heat low.' : 'Dry rubbing wasted fuel as heat.'}`,
      hint: 'Drive for a few seconds on the snow.',
    },
    {
      id: 'ice', ncert: 'Increasing friction: sand',
      title: 'Black ice!',
      when: c => c.rw.contact && c.rw.surf === 'ice' && c.G.sand > 0,
      snap: (c, m) => { m.ice = c.rw.Fmax; },
      steps: [
        { title: 'Black ice!', text: () => 'Ice is very smooth. Look how tiny the grip limit is.', spot: 'tyre', arrows: ['L', 'F'], limitDir: 'fwd', mag: 'contact' },
        { title: 'Make it rough', text: () => 'Sand grains add bumps. More bumps, more friction.', spot: 'tyre', arrows: ['L', 'F'], limitDir: 'fwd' },
      ],
      task: { text: 'Tap SAND to roughen the ice.', arrows: ['L', 'F'], limitDir: 'fwd', max: 12,
        start: (c, m) => { m.sand = 0; m.n0 = c.G.sand; },
        done: (c, m) => { if (c.rw.surf === 'sand') m.sand = Math.max(m.sand, c.rw.Fmax); return c.G.sand < m.n0 && c.rw.surf === 'sand' && gripping(c); } },
      found: (c, m) => m.sand ? `Sand raised your grip limit from ${fN(m.ice)} to ${fN(m.sand)}.` : 'Sand grains roughen the ice and increase friction.',
      hint: 'On black ice, tap SAND.',
    },
    {
      id: 'chains', ncert: 'Increasing friction: chains',
      title: 'Snow chains',
      when: c => c.G.found.has('bearing') && c.rw.contact && c.rw.surf === 'snow' && slopeNow(c) > 0.18,
      snap: (c, m) => { m.pull = slopePull(c.J, slopeNow(c)); m.lim = c.rw.Fmax; },
      steps: [
        { title: 'Steep, packed snow', text: () => 'Part of the jeep\'s weight pulls it back down the slope.', spot: 'wide', arrows: ['S'], angle: true },
        { title: c => c.setup.tyre === 'chain' ? 'Chains bite' : 'No chains', text: c => c.setup.tyre === 'chain' ? 'Chains dig into snow, like grooves on a shoe sole.' : 'Without chains, the tyre can\'t bite the snow.', spot: 'tyre', arrows: ['L', 'F'], limitDir: 'fwd', mag: 'contact' },
      ],
      task: { text: 'Climb to the top.', arrows: ['S', 'L', 'F'], limitDir: 'fwd', angle: true, max: 12,
        start: (c, m) => { m.x0 = c.J.x; },
        done: (c, m) => climbDone(c, m) },
      found: (c, m) => `${c.setup.tyre === 'chain' ? 'Chains' : 'Plain treads'} gave ${fN(m.lim)} of grip against a ${fN(m.pull)} pull.`,
      hint: 'Climb the steep snow.',
    },
  ],
};
