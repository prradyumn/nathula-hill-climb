// A simple, low-load route map: one mountain seen from the side, the road climbing from
// Gangtok (1,650 m) to Nathula (4,310 m), five numbered stops and one icon each.
// Same side-on view as the game itself, so children read it at a glance.
export const STOPS = [[150, 452], [345, 382], [535, 300], [715, 205], [880, 112]];
export const STOP_NAMES = ['Gangtok', 'Monsoon road', 'Landslide zone', 'Tsomgo Lake', 'Nathula Pass'];
const ROAD = 'M40 485 C 110 470, 120 455, 150 452 S 280 410, 345 382 S 470 335, 535 300 S 660 240, 715 205 S 840 140, 880 112 S 940 92, 975 86';

// Tiny flat icons, drawn next to each stop.
const ICON = [
  // houses
  x => `<g transform="translate(${x[0] - 78} ${x[1] - 46})"><path d="M0 22 L14 10 L28 22 V40 H0Z" fill="#f4ead4"/><path d="M-3 23 L14 8 L31 23" fill="none" stroke="#c63f2c" stroke-width="5" stroke-linejoin="round"/><path d="M24 30 L36 20 L48 30 V40 H24Z" fill="#e9dcc0"/><path d="M21 31 L36 18 L51 31" fill="none" stroke="#2f9a4a" stroke-width="4.5" stroke-linejoin="round"/></g>`,
  // rain
  x => `<g transform="translate(${x[0] - 92} ${x[1] - 70})"><ellipse cx="22" cy="14" rx="26" ry="13" fill="#8fa3b8"/>${[6, 20, 34].map(d => `<path d="M${d} 34 l-4 10" stroke="#3b82c4" stroke-width="4" stroke-linecap="round"/>`).join('')}</g>`,
  // rocks
  x => `<g transform="translate(${x[0] - 84} ${x[1] - 34})"><path d="M0 26 L10 8 L24 4 L32 18 L28 26Z" fill="#9b8a70"/><path d="M22 26 L34 12 L46 16 L50 26Z" fill="#7d6d56"/></g>`,
  // lake
  x => `<g transform="translate(${x[0] - 96} ${x[1] - 18})"><ellipse cx="30" cy="10" rx="34" ry="10" fill="#4fb3d9"/><ellipse cx="22" cy="7" rx="12" ry="3" fill="#bfe6f4"/></g>`,
  // prayer flags
  x => `<g transform="translate(${x[0] + 26} ${x[1] - 4})"><path d="M0 4 Q22 18 44 4" fill="none" stroke="#6b4a2f" stroke-width="2"/>${['#2f6fd0', '#f4f4f0', '#d63a32', '#2f9a4a', '#f2c230'].map((c, k) => `<rect x="${3 + k * 8}" y="${7 + (k === 2 ? 4 : k % 2 ? 3 : 1)}" width="6" height="9" fill="${c}"/>`).join('')}</g>`,
];

export function simpleMapSvg({ labels = false, snow = false } = {}) {
  return `
  <defs>
    <linearGradient id="sm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcd8ee"/><stop offset="1" stop-color="#f4eee3"/></linearGradient>
    <linearGradient id="sm-hill" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#7fae5c"/><stop offset=".5" stop-color="#5f8f4a"/><stop offset=".74" stop-color="#8a8f8c"/><stop offset=".86" stop-color="#f4f8fb"/></linearGradient>
  </defs>
  <rect width="1000" height="560" fill="url(#sm-sky)"/>
  <path d="M0 330 L120 250 L210 290 L330 170 L420 230 L560 110 L650 175 L780 70 L880 120 L1000 60 V560 H0Z" fill="#cdd9e6"/>
  <path d="M330 170 L300 196 L318 192 L330 178 L344 192 L360 190Z M560 110 L532 136 L552 132 L560 120 L574 134 L590 130Z M780 70 L752 96 L770 92 L780 80 L794 94 L810 90Z" fill="#ffffff"/>
  <path d="M0 520 C 140 490, 260 430, 380 380 S 640 250, 760 180 S 900 80, 1000 70 V560 H0Z" fill="url(#sm-hill)"/>
  <path d="M0 560 V535 C 200 520, 420 470, 620 420 S 880 330, 1000 300 V560Z" fill="#4f7c3f" opacity=".55"/>
  <path d="${ROAD}" fill="none" stroke="#3a3f46" stroke-width="15" stroke-linecap="round"/>
  <path d="${ROAD}" fill="none" stroke="#e8d9a8" stroke-width="2.5" stroke-dasharray="12 12" stroke-linecap="round"/>
  ${snow ? `<g class="snow">${Array.from({ length: 5 }, (_, k) => `<ellipse cx="${760 + k * 55}" cy="${14 + (k % 2) * 18}" rx="80" ry="30" fill="#ffffff" opacity=".85"/>`).join('')}</g>` : ''}
  ${STOPS.map((p, k) => ICON[k](p)).join('')}
  ${labels ? STOPS.map((p, k) => `<g class="sm-stop" transform="translate(${p[0]} ${p[1]})"><circle r="20" fill="#fffdf8" stroke="#1e2a3a" stroke-width="3"/><text y="7" text-anchor="middle" class="sm-n">${k + 1}</text>
      <text x="${k === 4 ? -30 : 0}" y="${k === 4 ? 6 : 46}" text-anchor="${k === 4 ? 'end' : 'middle'}" class="sm-lab">${STOP_NAMES[k]}${k === 0 ? ' · 1,650 m' : k === 4 ? ' · 4,310 m' : ''}</text></g>`).join('') : ''}`;
}
