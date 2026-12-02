// Story hook assets: Ludo sprites/spritesheets (packed by hand from the Ludo animation pack) and ElevenLabs narration.
const pema = new URL('../assets/images/story/pema_sheet.webp', import.meta.url).href;
const dawa = new URL('../assets/images/story/dawa_sheet.webp', import.meta.url).href;
const medbox = new URL('../assets/images/story/medbox.webp', import.meta.url).href;
const a1 = new URL('../assets/audio/story_1.mp3', import.meta.url).href;
const a2 = new URL('../assets/audio/story_2.mp3', import.meta.url).href;
const a3 = new URL('../assets/audio/story_3.mp3', import.meta.url).href;
const meta = {"pema": {"cols": 4, "rows": 2, "frames": 8, "fw": 164, "fh": 340}, "dawa": {"cols": 4, "rows": 2, "frames": 8, "fw": 138, "fh": 280}};
const pemaFace = new URL('../assets/images/story/pema_face.webp', import.meta.url).href;
const dawaFace = new URL('../assets/images/story/dawa_face.webp', import.meta.url).href;
const tashiFace = new URL('../assets/images/story/tashi_face.webp', import.meta.url).href;
export const STORY = {
  pema: { url: pema, ...meta.pema },
  dawa: { url: dawa, ...meta.dawa },
  medbox,
  faces: { pema: pemaFace, dawa: dawaFace, tashi: tashiFace },
  audio: [a1, a2, a3],
  dur: [10.2, 10.6, 7.5], // narration lengths (s), so the characters' lines are timed to the voice
};
