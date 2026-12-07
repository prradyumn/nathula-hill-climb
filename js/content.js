// All teaching text for the Friction Hill Climb simulation, kept in one place for review.
// NCERT mapping: old NCERT Class 8 "Friction"; Curiosity Class 8 Ch 5 "Exploring Forces".

export const GAME = {
  title: 'Friction Hill Climb',
  subtitle: 'A science simulation: drive a jeep on five test roads and find out how friction works.',
};

// Each experiment is a fair test:
//   outcome  what the child can explain by the end (learning outcome, shown on the brief)
//   variable what the child changes (change = short form for the experiment list)
//   measure  what the child measures; same = what is kept the same
//   brief    the aim; steps = what to do, in order; goal = the HUD goal line; tip = the first instruction on the road
//   predict  prediction + reasons ("Why do you think so?"); check(G) compares the prediction with the result
//   col/val  the column name and value for the results table (one row per drive)
//   cer      "Explain your result": claim + evidence (from the child's own table) + reasoning

export const STAGE_TEXT = {
  1: {
    place: 'Dry road', road: 'Dry tarmac with an oil patch', km: 'Experiment 1',
    idea: 'Friction makes driving possible',
    outcome: 'Explain which force pushes a jeep forward, and why it hardly moves on oil.',
    variable: 'The road surface: dry tarmac, then an oil patch.', change: 'the road surface (dry or oily)',
    measure: 'The grip limit on each surface, and how long the wheels slide.',
    same: 'The jeep, the tyres and the load.',
    brief: 'Compare a dry road with an oily one to find out which force really pushes a jeep forward.',
    steps: [
      'Hold GAS to drive. Press low for gentle power, high for full power.',
      'When a card appears, read it, tap Next, then do what it says.',
      'Drive over the oil patch, then on to the finish flag.',
    ],
    predict: {
      q: 'Oil leaves almost no friction. What will happen on the oil patch?',
      options: [
        { id: 'faster', text: 'The jeep will go faster' },
        { id: 'spin', text: 'The wheels will spin and the jeep will hardly move' },
        { id: 'same', text: 'Nothing will change' },
      ],
      answer: 'spin',
      reasons: ['Friction from the road is what pushes the tyres forward', 'Friction only ever slows things down', 'I am not sure yet. I will find out.'],
    },
    check: (G, p) => !G.found.has('oil') ? { result: 'You did not reach the oil patch, so this is not tested yet.', verdict: 'open', note: 'Drive over the oil patch.' }
      : { result: `On the oil patch the grip limit fell to ${p.oilPct}% of the dry road. The wheels spun and the jeep hardly moved.`, verdict: G.choice === 'spin' ? 'yes' : 'no' },
    col: 'Surface',
    cer: {
      claim: ['On oil the wheels spun and the jeep hardly moved', 'On oil the jeep went faster', 'Oil made no difference to the jeep'],
      reason: ['Friction from the road pushes the tyre forward, and oil leaves almost none', 'The engine pushes the jeep directly, not the road', 'Oil makes the jeep heavier'],
    },
    goal: 'Reach the finish flag.',
    tip: 'Hold GAS to drive. Press low for gentle power, high for full power.',
    explain: {
      title: 'Friction pushes the jeep forward',
      lines: [
        'The tyre pushes the road backwards. Friction from the road pushes the tyre forwards.',
        'Friction always opposes the relative motion between two surfaces in contact, and it acts on both of them.',
        'When you lift off the gas, rolling friction and air resistance slow the jeep down.',
      ],
    },
    quiz: [
      { q: 'On your climb, which force actually pushed the jeep forward?',
        options: ['The engine pushed the jeep directly', 'Friction from the road on the tyres', 'Nothing. Friction only ever slows things down', 'The jeep’s weight rolled it forward'], answer: 1,
        fb: ['The engine only turns the wheels. On the oil spill the wheels turned and you hardly moved: no grip, no push.', '', 'Friction opposes sliding between the tyre and the road. Here it stops the tyre sliding back, so it pushes the jeep forward.', 'On a climb your weight pulls you back down the slope, not forward.'],
        why: 'The tyre pushes the road backwards; friction from the road pushes the tyre forwards.',
        ev: G => G.found.has('oil') ? 'Your drive: on the oil spill your wheels spun and the jeep barely moved.' : 'Your drive: every metre you climbed came from friction at the tyres.' },
      { q: 'Real life: you walk on a dry road. Which way does friction from the ground push your shoe?', real: true,
        options: ['Backwards, against you', 'Forwards, the way you walk', 'Straight up', 'No friction acts when you walk'], answer: 1,
        fb: ['Your foot pushes the ground backwards; the ground’s friction pushes your foot the other way: forwards.', '', 'Straight up is the floor pressing on you, not friction.', 'Try walking on a wet polished floor. Without friction you cannot walk.'],
        why: 'Your foot pushes the ground back, friction pushes you forward, just like the tyre.' },
    ],
  },
  2: {
    place: 'Wet road', road: 'Wet tarmac and mud', km: 'Experiment 2',
    idea: 'Friction depends on the surfaces',
    outcome: 'Explain why treaded tyres grip a wet road better than smooth tyres.',
    variable: 'The tyres: smooth or treaded.', change: 'the tyres',
    measure: 'How long the tyres slide, and how far up the road the jeep gets.',
    same: 'The road, the jeep, the load and how you drive.',
    brief: 'Find out how the road surface and the tyre surface change friction. The road is wet and muddy, with two steep climbs.',
    steps: [
      'Pick the tyres you think will grip better.',
      'Drive through the mud and up both steep wet climbs.',
      'Watch the grip meter. Red means the tyre is sliding.',
      'Then drive again with the other tyres. The results table compares your drives.',
    ],
    predict: {
      q: 'Which tyres will grip the wet climbs better?',
      options: [
        { id: 'smooth', text: 'Smooth, worn tyres', icon: 'tyre_smooth' },
        { id: 'tread', text: 'Tyres with deep treads', icon: 'tyre_tread' },
      ],
      answer: 'tread', setup: 'tyre',
      reasons: ['Treads have grooves and edges that grip the road', 'Smooth tyres touch more of the road, so they grip more', 'I am not sure yet. I will find out.'],
    },
    check: (G, p) => setupCheck(G, `With ${G.setup.tyre === 'tread' ? 'treaded' : 'smooth'} tyres`, 'Drive again with the other tyres and compare.'),
    col: 'Tyres', val: s => s.tyre === 'tread' ? 'Treaded' : 'Smooth',
    cer: {
      claim: ['Treaded tyres gripped the wet road better than smooth tyres', 'Smooth tyres gripped the wet road better', 'The tyres made no difference'],
      reason: ['Treads push water away and give edges that grip, so friction is bigger', 'Treads make the jeep heavier', 'Water makes the road rougher'],
    },
    goal: 'Climb both wet hills and reach the finish flag.',
    tip: 'Watch the grip meter. If it turns red, your tyres are sliding.',
    explain: {
      title: 'Rough surfaces grip, smooth surfaces slip',
      lines: [
        'Friction depends on the nature of the two surfaces. A thin layer of water sits between the tyre and the road and acts like a lubricant, so there is less friction.',
        'Treads are grooves that push water away and give the tyre more edges to grip the road.',
        'That is why the soles of shoes and the tyres of vehicles are treaded.',
      ],
    },
    quiz: [
      { q: 'Why did smooth tyres slip on the wet climb while treaded tyres held?',
        options: ['Water makes the road heavier', 'Water fills the tiny bumps; treads push it away so rubber touches the road', 'Treads make the tyre heavier, pressing it down', 'A wet road has no friction at all'], answer: 1,
        fb: ['Water does not change the road’s weight. It fills the tiny bumps that lock with the tyre.', '', 'Treads weigh almost nothing extra. They give the water somewhere to go.', 'Some friction is left on a wet road, just less. Your treaded tyres still gripped.'],
        why: 'Friction depends on the surfaces. Water and clay smooth the road; treads clear them and grip.',
        ev: G => `Your drive: ${G.setup.tyre === 'smooth' ? 'smooth' : 'treaded'} tyres, sliding for ${Math.round(G.report.slipTime)} s in total.` },
      { q: 'Real life: a wet bathroom floor is slippery. What helps most?', real: true,
        options: ['More water, so you glide', 'A rough mat or slippers with treads', 'Walking faster', 'Nothing changes friction on tiles'], answer: 1,
        fb: ['More water fills even more of the tiny bumps: less friction.', '', 'Faster steps push harder sideways and make slipping more likely.', 'Rough surfaces and treads add bumps that grip, on tiles too.'],
        why: 'A rough mat or treaded slippers give the bumps something to lock into.' },
    ],
  },
  3: {
    place: 'Loose gravel', road: 'Loose gravel on steep climbs', km: 'Experiment 3',
    idea: 'Static friction is stronger than sliding friction',
    outcome: 'Explain why a gripping tyre pushes harder than a spinning one.',
    variable: 'How hard you press GAS when you start.', change: 'how hard you press GAS',
    measure: 'How long the rear wheel spins, and how far up the road the jeep gets.',
    same: 'The road, the tyres, the jeep and the load.',
    brief: 'Compare static friction (the tyre grips) with sliding friction (the tyre spins). You must stop and restart on two steep gravel climbs.',
    steps: [
      'Stop at each red STOP sign and wait until it turns to GO.',
      'Pull away up the gravel. Try gentle gas, and try full gas.',
      'Watch the rear wheel: does it grip, or does it spin?',
      'Then drive again pressing GAS the other way, and compare your results.',
    ],
    predict: {
      q: 'Starting from a stop on steep gravel, how should you press the gas?',
      options: [
        { id: 'full', text: 'Full power, as hard as I can' },
        { id: 'gentle', text: 'Gently, so the tyres don’t spin' },
      ],
      answer: 'gentle', setup: 'throttle',
      reasons: ['More gas always means more push', 'A spinning tyre slides, and sliding friction is smaller', 'I am not sure yet. I will find out.'],
    },
    check: (G, p) => {
      const res = `You pressed GAS ${p.gas}. The rear wheel spun for ${Math.round(G.report.slipTime)} s and you ${G.win ? 'reached the finish' : `got stuck at ${G.report.pct}% of the road`}.`;
      const gentle = p.gasAvg < 0.7;
      if (G.choice === 'gentle') return { result: res, verdict: G.win && gentle ? 'yes' : 'open', note: gentle ? 'Watch the grip meter and try again.' : 'You predicted gentle, but you pressed hard. Try pressing gently.' };
      return { result: res, verdict: !G.win && !gentle ? 'no' : 'open', note: gentle ? 'You predicted full power, but you pressed gently. Try full power to test it.' : 'Now try pressing gently and compare.' };
    },
    col: 'How you pressed GAS',
    cer: {
      claim: ['Pressing GAS gently climbed better than full power', 'Full power always climbed better', 'How I pressed GAS made no difference'],
      reason: ['A gripping tyre has static friction, which is bigger than sliding friction', 'A spinning wheel pushes harder than a gripping one', 'Gravel has no friction'],
    },
    goal: 'Stop at each STOP sign, then climb the gravel to the finish flag.',
    tip: 'Keep the grip meter out of the red. If the wheel spins, ease off.',
    explain: {
      title: 'A gripping tyre beats a spinning tyre',
      lines: [
        'While the tyre grips, the friction is static friction. It can push hard.',
        'If you press too hard, the tyre starts to slide. Sliding friction is smaller than static friction, so the push drops and the jeep stalls.',
        'Static friction is greater than sliding friction, and rolling friction is the smallest.',
      ],
    },
    quiz: [
      { q: 'On the gravel, you climbed best when the wheel did NOT spin. Why?',
        options: ['A spinning wheel pushes harder', 'A gripping tyre uses static friction, which is bigger than sliding friction', 'Gravel has no friction', 'Spinning makes the jeep lighter'], answer: 1,
        fb: ['A spinning wheel slides on the gravel, and sliding friction is smaller. It pushes less.', '', 'Gravel has plenty of friction while the tyre grips it.', 'Spinning does not change the jeep’s weight.'],
        why: 'Static friction (gripping) is bigger than sliding friction, so start gently and keep the tyre gripping.',
        ev: G => `Your drive: the rear wheel spun for ${Math.round(G.report.slipTime)} s.` + (G.found.has('static') ? ' You saw the push drop the moment it started to spin.' : '') },
      { q: 'Real life: a kabaddi raider turning fast plants a bare foot firmly instead of letting it skid. Why?', real: true,
        options: ['A skidding foot grips more', 'A planted foot that does not slide holds with static friction, which is bigger', 'Skidding makes the mat rougher', 'Friction does not matter on a mat'], answer: 1,
        fb: ['Once the foot skids, only the smaller sliding friction holds it.', '', 'The mat does not change; the foot’s grip does.', 'Without friction the raider could not turn at all.'],
        why: 'Gripping (static) friction is bigger than sliding friction, for feet as for tyres.' },
    ],
  },
  4: {
    place: 'Packed snow', road: 'Packed snow on steep climbs', km: 'Experiment 4',
    idea: 'Pressing harder gives more friction',
    outcome: 'Explain how pressing two surfaces together harder changes friction.',
    variable: 'The load: with or without sandbags.', change: 'the load (sandbags)',
    measure: 'How long the rear tyres slide, and how far up the road the jeep gets.',
    same: 'The snowy road, the tyres, the jeep and how you drive.',
    brief: 'Find out how the force pressing two surfaces together changes friction. The rear wheels drive this jeep, and the snow is slippery.',
    steps: [
      'Choose: load sandbags over the rear wheels, or not.',
      'Stop at the STOP sign, then pull away gently on the snow.',
      'Watch the blue arrows. They show how hard each tyre is pressed down.',
      'Then drive again with the other load, and compare your results.',
    ],
    predict: {
      q: 'Will loading sandbags over the rear (driving) wheels help you climb?',
      options: [
        { id: 0, text: 'No sandbags, a lighter jeep is better', icon: 'empty' },
        { id: 500, text: 'Load 10 sandbags over the rear wheels', icon: 'sandbag' },
      ],
      answer: 500, setup: 'load',
      reasons: ['Pressing the tyres down harder gives more friction', 'A lighter jeep is easier to push uphill', 'I am not sure yet. I will find out.'],
    },
    check: (G, p) => setupCheck(G, G.setup.load ? 'With sandbags' : 'Without sandbags', 'Drive again with the other load and compare.'),
    col: 'Load', val: s => s.load ? '500 kg sandbags' : 'No sandbags',
    cer: {
      claim: ['With sandbags over the rear wheels, the tyres slid less on the snow', 'Without sandbags the jeep climbed better', 'The load made no difference'],
      reason: ['Pressing two surfaces together harder makes the friction between them bigger', 'Heavier things get pulled uphill', 'Sandbags melt the snow'],
    },
    goal: 'Climb both snowy slopes to the finish flag.',
    tip: 'Gentle on the gas. Snow has much less friction than tarmac.',
    explain: {
      title: 'Press harder, grip harder',
      lines: [
        'Friction depends on how hard the two surfaces are pressed together.',
        'The sandbags press the driving tyres harder onto the snow, so the friction on them increases.',
        'It is harder to drag a mat when a friend sits on it, for the same reason.',
      ],
    },
    quiz: [
      { q: 'The sandbags helped you climb the snow. What did they really do?',
        options: ['Made the jeep heavier, so gravity pulled it uphill', 'Pressed the rear tyres harder onto the snow, so friction increased', 'Melted the snow under the tyres', 'Made the snow rougher'], answer: 1,
        fb: ['Part of the weight always pulls back down the slope, so extra weight pulls you back more. The gain is the bigger grip.', '', 'Sandbags do not warm the snow.', 'The snow stayed the same. The pressing force changed.'],
        why: 'The harder two surfaces are pressed together, the bigger the friction between them.',
        ev: G => G.setup.load ? `Your drive: with 500 kg of sandbags, your tyres slid for only ${Math.round(G.report.slipTime)} s.` : `Your drive: without sandbags your tyres slid for ${Math.round(G.report.slipTime)} s.` },
      { q: 'Real life: why is a school bag full of books harder to drag across the floor than an empty one?', real: true,
        options: ['It presses harder on the floor, so friction is bigger', 'The floor gets rougher', 'Books are slippery', 'Friction does not depend on pressing'], answer: 0,
        fb: ['', 'The floor is the same. The pressing force changed.', 'The books are inside; only the bag touches the floor.', 'You felt it with the sandbags: pressed harder, more friction.'],
        why: 'More pressing force between the surfaces means more friction.' },
    ],
  },
  5: {
    place: 'Snow and ice', road: 'Steep snow with icy patches', km: 'Experiment 5',
    idea: 'Friction is a necessary evil',
    outcome: 'Explain why friction is a necessary evil: where we increase it and where we reduce it.',
    variable: 'Snow chains and greased wheel bearings.', change: 'snow chains and grease',
    measure: 'Fuel left at the end, how hot the bearings get, and how long the tyres slide.',
    same: 'The road, the load and the sand you are given.',
    brief: 'Find out when friction helps and when it wastes energy. The road has icy patches and steep snow, and the wheel bearings are dry.',
    steps: [
      'Choose what to fit: snow chains, grease for the bearings, both or neither. For a fair test, change only one of them between drives.',
      'Watch the bearing temperature in the zoom window.',
      'On ice, tap SAND to make the road rougher.',
      'Reach the finish flag before the fuel runs out.',
    ],
    predict: {
      q: 'Set up the jeep for the pass. Which do you need?',
      multi: true,
      options: [
        { id: 'chain', text: 'Fit snow chains on the tyres', icon: 'tyre_chain' },
        { id: 'grease', text: 'Grease the dry wheel bearings', icon: 'grease' },
      ],
      answer: ['chain', 'grease'], setup: 'multi',
      reasons: ['Chains add grip on snow, and grease cuts friction that wastes fuel', 'Both chains and grease add grip', 'I am not sure yet. I will find out.'],
    },
    check: (G, p) => setupCheck(G, `With ${G.setup.tyre === 'chain' ? 'chains' : 'no chains'} and ${G.setup.greased ? 'greased' : 'dry'} bearings`, 'Change one thing (chains or grease) and drive again to compare.', ` You finished with ${Math.round(G.report.fuel)}% fuel.`),
    col: 'Chains · Bearings', val: s => `${s.tyre === 'chain' ? 'Chains' : 'No chains'} · ${s.greased ? 'greased' : 'dry'}`,
    cer: {
      claim: ['Chains helped the tyres grip, and grease saved fuel', 'Chains and grease both reduced friction', 'Neither made a difference'],
      reason: ['We increase friction where we need grip, and reduce it where it wastes energy as heat', 'Friction is always bad, so less is always better', 'Friction is always good, so more is always better'],
    },
    goal: 'Reach the finish flag before the fuel runs out.',
    tip: 'On ice, tap SAND to roughen the road ahead.',
    explain: {
      title: 'Friction: a friend and a foe',
      lines: [
        'We increase friction where we need grip: chains bite into snow, and sand makes ice rough.',
        'We reduce friction where it wastes energy: grease and ball bearings let the wheels turn freely. Rolling replaces sliding.',
        'Friction also produces heat. Dry bearings get hot and waste fuel. That is why friction is called a necessary evil.',
      ],
    },
    quiz: [
      { q: 'Chains and greased bearings both helped you. What did each one do?',
        options: ['Both increased friction', 'Chains increased friction for grip; grease reduced friction that wastes fuel', 'Both reduced friction', 'Chains reduced friction; grease increased it'], answer: 1,
        fb: ['Grease does the opposite of chains: it makes the bearing surfaces slide easily.', '', 'Chains dig into snow and ice to add grip.', 'It is the other way round.'],
        why: 'Friction is a friend for grip and an enemy where parts rub and waste energy as heat.',
        ev: G => `Your drive: ${G.setup.tyre === 'chain' ? 'chains' : 'no chains'} and ${G.setup.greased ? 'greased' : 'dry'} bearings; you reached the top with ${Math.round(G.report.fuel)}% fuel.` },
      { q: 'Real life: gymnasts rub chalk on their hands, but a carrom board gets fine powder. Why?', real: true,
        options: ['Both reduce friction', 'Chalk increases grip on the bar; powder reduces friction so the coins slide', 'Both increase friction', 'Neither changes friction'], answer: 1,
        fb: ['Chalk soaks up sweat so the hands grip more, not less.', '', 'Carrom powder is there so the striker slides further.', 'Both change friction, in opposite directions.'],
        why: 'We increase friction where we need grip and reduce it where we want things to slide.' },
    ],
  },
};

// Prediction check for experiments where the prediction picks the setup (2, 4, 5):
// the prediction says "this setup will climb". Finishing supports it; getting stuck with
// the predicted-best setup is not clear yet (it may be how the jeep was driven).
function setupCheck(G, what, again, extra = '') {
  const stop = { fuel: 'ran out of fuel', flip: 'toppled over' }[G.why] || 'got stuck';
  const result = `${what} you ${G.win ? 'reached the finish' : `${stop} at ${G.report.pct}% of the road`}. The tyres slid for ${Math.round(G.report.slipTime)} s.${G.win ? extra : ''}`;
  if (G.win) return { result, verdict: 'yes', note: again };
  return { result, verdict: G.predicted ? 'open' : 'no', note: G.predicted ? 'Watch the grip meter and try again. ' + again : again };
}
export const VERDICT = {
  yes: 'Your result supports your prediction.',
  no: 'Your result does not support your prediction. That is useful: scientists change their ideas when the data disagrees.',
  open: 'Not clear yet.',
};

// Key words, opened from the brief. Plain definitions matched to the NCERT chapter.
export const GLOSSARY = [
  ['Friction', 'A force between two surfaces in contact that opposes their sliding over each other.'],
  ['Static friction', 'Friction while the surfaces are not sliding, for example a tyre gripping the road.'],
  ['Limiting friction (grip limit)', 'The most static friction two surfaces can give. Push harder than this and they start to slide.'],
  ['Sliding friction', 'Friction while one surface slides over another. It is smaller than limiting friction.'],
  ['Rolling friction', 'Friction when a wheel or ball rolls. It is much smaller than sliding friction.'],
  ['Fluid friction', 'The push back from a liquid or gas (like water or air) on something moving through it. Air resistance is fluid friction.'],
  ['Lubricant', 'A substance such as oil or grease that forms a thin layer between surfaces and reduces friction.'],
  ['Pressing force', 'How hard two surfaces are pushed together. The bigger it is, the bigger the friction.'],
  ['Weight', 'The pull of the Earth on an object. On a slope, part of the weight pulls the object down the slope.'],
  ['Newton (N)', 'The unit of force. A 1 kg bag of sugar weighs about 10 N.'],
  ['Fair test', 'An experiment where you change only one thing, measure the result, and keep everything else the same.'],
];

// Roadside labels: [text, x position]. They name the test surface ahead (text drawn by the game so it can be translated).
export const SIGNS = {
  1: [['TEST ROAD: DRY TARMAC', 30], ['OIL PATCH AHEAD', 150]],
  2: [['WET ROAD AND MUD', 30], ['STEEP WET CLIMB', 122]],
  3: [['LOOSE GRAVEL', 30], ['STOP SIGN AHEAD', 232]],
  4: [['PACKED SNOW', 30], ['STEEP SNOW CLIMB', 232]],
  5: [['ICE AHEAD: USE SAND', 30], ['FINISH AHEAD', 420]],
};

export const FAIL_TEXT = {
  stuck_slip: 'Your rear tyre was sliding. Sliding friction is smaller than static friction, so it could not push the jeep up.',
  stuck_power: 'The tyres held, but there was not enough push. Press the gas a little harder.',
  fuel: 'Out of fuel! Some of the engine’s work was lost as heat in the dry bearings.',
  flip: 'The jeep toppled over. Ease off on the crests and land on both wheels.',
};
