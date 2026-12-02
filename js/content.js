// All teaching text for Nathula Hill Climb, kept in one place for review.
// NCERT mapping: old NCERT Class 8 "Friction"; Curiosity Class 8 Ch 5 "Exploring Forces".

export const GAME = {
  title: 'Nathula Hill Climb',
  subtitle: 'Drive from Gangtok to Nathula Pass. Win each climb with the science of friction.',
};

export const STAGE_TEXT = {
  1: {
    place: 'Gangtok', road: 'Dry tarmac', km: 'Stage 1',
    idea: 'Friction makes driving possible',
    brief: 'Welcome to Sikkim! A dry, sunny road out of Gangtok. Let’s see what really pushes a jeep forward.',
    predict: {
      q: 'What would happen if this road had no friction at all?',
      options: [
        { id: 'faster', text: 'The jeep would go faster' },
        { id: 'spin', text: 'The wheels would spin and the jeep would not move' },
        { id: 'same', text: 'Nothing would change' },
      ],
      answer: 'spin',
    },
    goal: 'Reach the Gangtok viewpoint.',
    tip: 'Hold the gas pedal. Press low for gentle power, high for full power.',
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
    place: 'Monsoon road', road: 'Wet tarmac and mud', km: 'Stage 2',
    idea: 'Friction depends on the surfaces',
    brief: 'The monsoon has arrived. The road is wet and muddy, and there are two steep climbs ahead.',
    predict: {
      q: 'Which tyres will grip the wet climbs better?',
      options: [
        { id: 'smooth', text: 'Smooth, worn tyres', icon: 'tyre_smooth' },
        { id: 'tread', text: 'Tyres with deep treads', icon: 'tyre_tread' },
      ],
      answer: 'tread', setup: 'tyre',
    },
    goal: 'Climb both wet hills.',
    tip: 'Watch the grip meter. If it turns red, your tyres are sliding.',
    explain: {
      title: 'Rough surfaces grip, smooth surfaces slip',
      lines: [
        'Friction depends on the nature of the two surfaces. Water makes the road smoother, so there is less friction.',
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
    place: 'Landslide zone', road: 'Loose gravel', km: 'Stage 3',
    idea: 'Static friction is stronger than sliding friction',
    brief: 'A landslide has left loose gravel on two steep climbs. A BRO flagman stops traffic at the bottom of each climb.',
    predict: {
      q: 'Starting from a stop on steep gravel, how should you press the gas?',
      options: [
        { id: 'full', text: 'Full power, as hard as I can' },
        { id: 'gentle', text: 'Gently, so the tyres don’t spin' },
      ],
      answer: 'gentle', setup: 'throttle',
    },
    goal: 'Climb both gravel slopes after the flagman waves you on.',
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
    place: 'Tsomgo Lake', road: 'Packed snow', km: 'Stage 4',
    idea: 'Pressing harder gives more friction',
    brief: 'Snow at Tsomgo Lake. The rear wheels drive this jeep, and the snow is slippery.',
    predict: {
      q: 'Will loading sandbags over the rear (driving) wheels help you climb?',
      options: [
        { id: 0, text: 'No sandbags, a lighter jeep is better', icon: 'empty' },
        { id: 500, text: 'Load 10 sandbags over the rear wheels', icon: 'sandbag' },
      ],
      answer: 500, setup: 'load',
    },
    goal: 'Climb the snowy slopes to the lake.',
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
        fb: ['Gravity always pulls down the slope. Extra weight actually pulls you back more; the win is the bigger grip.', '', 'Sandbags do not warm the snow.', 'The snow stayed the same. The pressing force changed.'],
        why: 'The harder two surfaces are pressed together, the bigger the friction between them.',
        ev: G => G.setup.load ? `Your drive: with 500 kg of sandbags, your tyres slid for only ${Math.round(G.report.slipTime)} s.` : `Your drive: without sandbags your tyres slid for ${Math.round(G.report.slipTime)} s.` },
      { q: 'Real life: why is a school bag full of books harder to drag across the floor than an empty one?', real: true,
        options: ['It presses harder on the floor, so friction is bigger', 'The floor gets rougher', 'Books are slippery', 'Friction does not depend on pressing'], answer: 0,
        fb: ['', 'The floor is the same. The pressing force changed.', 'The books are inside; only the bag touches the floor.', 'You felt it with the sandbags: pressed harder, more friction.'],
        why: 'More pressing force between the surfaces means more friction.' },
    ],
  },
  5: {
    place: 'Nathula Pass', road: 'Snow and ice', km: 'Stage 5',
    idea: 'Friction is a necessary evil',
    brief: 'The final climb to Nathula Pass at 4,310 m. Icy patches, steep snow, and your wheel bearings are dry and squeaking.',
    predict: {
      q: 'Set up the jeep for the pass. Which do you need?',
      multi: true,
      options: [
        { id: 'chain', text: 'Fit snow chains on the tyres', icon: 'tyre_chain' },
        { id: 'grease', text: 'Grease the dry wheel bearings', icon: 'grease' },
      ],
      answer: ['chain', 'grease'], setup: 'multi',
    },
    goal: 'Reach Nathula Pass before the fuel runs out.',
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

// Original BRO-style road signs (text drawn by the game so it can be translated).
// Road signs in Border Roads Organisation style: [text, x position]. They set the scene; they don't give answers.
export const SIGNS = {
  1: [['BE GENTLE ON MY CURVES', 30], ['CAUTION: OIL ON ROAD', 150]],
  2: [['MONSOON: ROAD SLIPPERY', 30], ['STEEP CLIMB AHEAD', 122]],
  3: [['LANDSLIDE ZONE: OBEY FLAGMAN', 30], ['ONE-WAY TRAFFIC AHEAD', 232]],
  4: [['YAKS HAVE RIGHT OF WAY', 30], ['TSOMGO LAKE 2 KM', 232]],
  5: [['BLACK ICE: CARRY SAND', 30], ['NATHULA 4,310 M', 420]],
};

export const FAIL_TEXT = {
  stuck_slip: 'Your rear tyre was sliding. Sliding friction is smaller than static friction, so it could not push the jeep up.',
  stuck_power: 'The tyres held, but there was not enough push. Press the gas a little harder.',
  fuel: 'Out of fuel! Some of the engine’s work was lost as heat in the dry bearings.',
  flip: 'The jeep toppled over. Ease off on the crests and land on both wheels.',
};
