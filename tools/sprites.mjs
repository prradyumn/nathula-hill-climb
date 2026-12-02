// Hand-authored vector sprites for Nathula Hill Climb.
// Each sprite: [name, width, height, svgBody]. Drawn with a 3-tone flat
// painted style (light / mid / shadow) and no outlines, to match the toon 3D.
// World sprites are bottom-anchored (feet at the bottom edge, centred).

const pine = (w, h, c) => `
  <rect x="${w / 2 - 7}" y="${h - 46}" width="14" height="46" rx="3" fill="#5B3A29"/>
  <rect x="${w / 2 - 7}" y="${h - 46}" width="6" height="46" rx="3" fill="#6E4834"/>
  ${[0, 1, 2, 3, 4].map(i => {
    const ty = 8 + i * (h - 60) / 5.2, by = ty + (h - 60) / 3.1, hw = 20 + i * (w / 2 - 22) / 4;
    return `<path d="M${w / 2} ${ty} L${w / 2 + hw} ${by} Q${w / 2} ${by + 10} ${w / 2 - hw} ${by} Z" fill="${c[1]}"/>
            <path d="M${w / 2} ${ty} L${w / 2 + hw} ${by} Q${w / 2 + hw * 0.4} ${by + 8} ${w / 2 + 2} ${by + 6} Z" fill="${c[2]}"/>
            <path d="M${w / 2} ${ty} L${w / 2 - hw * 0.55} ${by - 4} Q${w / 2 - hw * 0.3} ${by - 2} ${w / 2 - 2} ${by - 6} Z" fill="${c[0]}"/>`;
  }).join('')}`;

const blossom = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#C92E43"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.55}" fill="#EE5A6B"/>`;

export const SPRITES = [
  ['pine', 150, 320, pine(150, 320, ['#4C8A6C', '#2F5D50', '#22463C'])],
  ['pine_dark', 130, 280, pine(130, 280, ['#3D6E5C', '#264C42', '#1B3A32'])],

  ['rhodo', 230, 210, `
    <path d="M112 210 L106 150 L92 120 M108 160 L130 118 M106 175 L78 140" stroke="#5B3A29" stroke-width="9" stroke-linecap="round" fill="none"/>
    <ellipse cx="115" cy="95" rx="105" ry="72" fill="#2C5239"/>
    <ellipse cx="100" cy="82" rx="88" ry="58" fill="#3B6B4A"/>
    <ellipse cx="80" cy="66" rx="50" ry="32" fill="#4F8760"/>
    ${[[40, 70, 12], [70, 40, 11], [110, 32, 13], [150, 50, 12], [180, 85, 12], [60, 105, 11], [130, 92, 13], [95, 70, 10], [165, 120, 10], [35, 110, 9], [140, 140, 9], [90, 130, 10], [200, 110, 8]].map(b => blossom(...b)).join('')}`],

  ['bamboo', 170, 310, `
    ${[[50, 0, '#6F9A44'], [85, 18, '#86B357'], [118, 8, '#5E8A3A'], [70, 30, '#9CC26A']].map(([x, t, c]) =>
      `<path d="M${x} 310 Q${x - 8} ${160 + t} ${x + 18} ${t + 10}" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>`).join('')}
    ${[[30, 60], [120, 40], [150, 95], [20, 140], [100, 120], [60, 90], [140, 170], [40, 200], [110, 210]].map(([x, y]) =>
      `<path d="M${x} ${y} q22 -10 42 4 q-22 6 -42 -4z" fill="#7FA650"/><path d="M${x + 4} ${y + 10} q-24 -4 -38 12 q22 0 38 -12z" fill="#5E8A3A"/>`).join('')}`],

  ['house', 270, 230, `
    <rect x="34" y="96" width="202" height="134" fill="#E9E0D1"/>
    <rect x="34" y="96" width="70" height="134" fill="#D9CFBF"/>
    <rect x="28" y="200" width="214" height="30" fill="#8C7A66"/>
    <path d="M10 104 L135 22 L260 104 Z" fill="#B5432F"/>
    <path d="M135 22 L260 104 L135 104 Z" fill="#9A3626"/>
    <rect x="10" y="100" width="250" height="10" fill="#7E2C20"/>
    ${[[56, 128], [118, 128], [180, 128]].map(([x, y]) => `
      <rect x="${x}" y="${y}" width="40" height="44" fill="#E7A33E"/>
      <rect x="${x + 5}" y="${y + 5}" width="13" height="16" fill="#2C5A8C"/><rect x="${x + 22}" y="${y + 5}" width="13" height="16" fill="#2C5A8C"/>
      <rect x="${x + 5}" y="${y + 24}" width="13" height="15" fill="#2C5A8C"/><rect x="${x + 22}" y="${y + 24}" width="13" height="15" fill="#2C5A8C"/>
      <rect x="${x - 4}" y="${y - 6}" width="48" height="6" fill="#3E7C6A"/>`).join('')}
    <rect x="120" y="184" width="30" height="46" fill="#3E7C6A"/>
    <path d="M200 40 L200 14 L214 14 L214 52 Z" fill="#6B5A4A"/>`],

  ['house_green', 230, 200, `
    <rect x="30" y="86" width="170" height="114" fill="#F1E8DA"/>
    <rect x="30" y="86" width="60" height="114" fill="#DED3C2"/>
    <path d="M8 92 L115 26 L222 92 Z" fill="#3E7C6A"/>
    <path d="M115 26 L222 92 L115 92 Z" fill="#30665A"/>
    <rect x="8" y="88" width="214" height="9" fill="#25524A"/>
    ${[[48, 112], [140, 112]].map(([x, y]) => `
      <rect x="${x}" y="${y}" width="40" height="40" fill="#C9473A"/>
      <rect x="${x + 5}" y="${y + 5}" width="30" height="30" fill="#2C5A8C"/>
      <rect x="${x + 18}" y="${y + 5}" width="4" height="30" fill="#C9473A"/>`).join('')}
    <rect x="98" y="150" width="30" height="50" fill="#C9473A"/>`],

  ['gompa', 340, 310, `
    <rect x="40" y="150" width="260" height="160" fill="#F2EBDD"/>
    <rect x="40" y="150" width="90" height="160" fill="#DED4C3"/>
    <rect x="40" y="150" width="260" height="22" fill="#A8322D"/>
    <rect x="40" y="150" width="90" height="22" fill="#8C2824"/>
    <path d="M14 156 L170 108 L326 156 Z" fill="#E3A73A"/>
    <path d="M170 108 L326 156 L170 156 Z" fill="#C2862A"/>
    <rect x="96" y="70" width="148" height="48" fill="#F2EBDD"/>
    <rect x="96" y="70" width="148" height="14" fill="#A8322D"/>
    <path d="M70 76 L170 34 L270 76 Z" fill="#E3A73A"/>
    <path d="M170 34 L270 76 L170 76 Z" fill="#C2862A"/>
    <rect x="164" y="6" width="12" height="32" fill="#E3A73A"/>
    <circle cx="170" cy="8" r="8" fill="#F2C460"/>
    ${[66, 112, 210, 256].map(x => `<rect x="${x}" y="196" width="26" height="40" fill="#6E2E22"/><rect x="${x + 4}" y="200" width="18" height="32" fill="#2C5A8C"/>`).join('')}
    <rect x="148" y="226" width="44" height="84" fill="#A8322D"/>
    <rect x="154" y="232" width="32" height="78" fill="#7E2420"/>
    <circle cx="170" cy="96" r="10" fill="#E3A73A"/>`],

  ['chorten', 120, 210, `
    <rect x="10" y="176" width="100" height="34" fill="#E9E2D4"/><rect x="10" y="176" width="36" height="34" fill="#D4CBBB"/>
    <rect x="22" y="150" width="76" height="28" fill="#F4EFE5"/><rect x="22" y="150" width="28" height="28" fill="#DCD4C6"/>
    <path d="M24 152 Q24 100 60 96 Q96 100 96 152 Z" fill="#F7F3EA"/>
    <path d="M24 152 Q24 100 60 96 L60 152 Z" fill="#E2DACB"/>
    <rect x="48" y="80" width="24" height="18" fill="#F4EFE5"/>
    <path d="M52 80 L60 20 L68 80 Z" fill="#E3A73A"/><path d="M60 20 L68 80 L60 80 Z" fill="#C2862A"/>
    ${[34, 44, 54, 64].map(y => `<rect x="${60 - (80 - y) / 6 - 6}" y="${y}" width="${(80 - y) / 3 + 12}" height="3" fill="#C2862A"/>`).join('')}
    <circle cx="60" cy="14" r="6" fill="#F2C460"/>`],

  ['sign', 230, 180, `
    ${[34, 186].map(x => [0, 1, 2, 3, 4].map(i => `<rect x="${x}" y="${78 + i * 20}" width="12" height="20" fill="${i % 2 ? '#1F1F1F' : '#F2C230'}"/>`).join('')).join('')}
    <rect x="6" y="8" width="218" height="80" rx="6" fill="#1F1F1F"/>
    <rect x="12" y="14" width="206" height="68" rx="4" fill="#F2C230"/>`],

  ['fuel', 100, 116, `
    <rect x="12" y="22" width="76" height="92" rx="10" fill="#C8372D"/>
    <rect x="12" y="22" width="30" height="92" rx="10" fill="#E0574B"/>
    <path d="M20 40 L80 100 M80 40 L20 100" stroke="#9E2A22" stroke-width="7"/>
    <rect x="52" y="6" width="22" height="20" rx="4" fill="#3B3B3B"/>
    <rect x="22" y="8" width="26" height="14" rx="5" fill="none" stroke="#9E2A22" stroke-width="6"/>`],

  ['cloud', 320, 130, `
    <ellipse cx="160" cy="92" rx="150" ry="34" fill="#E6EDF2"/>
    <circle cx="100" cy="72" r="46" fill="#FFFFFF"/><circle cx="170" cy="56" r="56" fill="#FFFFFF"/>
    <circle cx="236" cy="78" r="38" fill="#FFFFFF"/>
    <ellipse cx="160" cy="100" rx="140" ry="24" fill="#FFFFFF"/>`],
  ['cloud2', 260, 110, `
    <ellipse cx="130" cy="80" rx="120" ry="26" fill="#E6EDF2"/>
    <circle cx="90" cy="60" r="38" fill="#FFFFFF"/><circle cx="150" cy="50" r="44" fill="#FFFFFF"/>
    <ellipse cx="130" cy="86" rx="110" ry="18" fill="#FFFFFF"/>`],

  ['rock', 130, 80, `
    <path d="M6 80 L18 34 L52 10 L96 18 L124 50 L126 80 Z" fill="#7A7F84"/>
    <path d="M52 10 L96 18 L124 50 L72 44 Z" fill="#9EA3A8"/>
    <path d="M6 80 L18 34 L60 54 L50 80 Z" fill="#62676C"/>`],
  ['rock_snow', 130, 84, `
    <path d="M6 84 L18 38 L52 14 L96 22 L124 54 L126 84 Z" fill="#7A7F84"/>
    <path d="M6 84 L18 38 L60 58 L50 84 Z" fill="#62676C"/>
    <path d="M18 38 L52 14 L96 22 L124 54 Q100 44 84 50 Q64 36 46 46 Q30 40 18 38 Z" fill="#F4F8FB"/>`],
  ['grass', 100, 54, `
    ${[[10, '#5E8A3A'], [26, '#7FA650'], [42, '#4F7A32'], [58, '#86B357'], [74, '#5E8A3A'], [88, '#7FA650']].map(([x, c], i) =>
      `<path d="M${x} 54 Q${x + (i % 2 ? 8 : -6)} ${20 + (i * 7) % 18} ${x + (i % 2 ? 14 : -2)} ${4 + (i * 11) % 14} Q${x + 4} 30 ${x + 8} 54 Z" fill="${c}"/>`).join('')}`],

  ['yak', 210, 150, `
    <rect x="44" y="104" width="16" height="44" rx="5" fill="#2E2421"/><rect x="72" y="106" width="16" height="42" rx="5" fill="#3A2E2A"/>
    <rect x="128" y="104" width="16" height="44" rx="5" fill="#2E2421"/><rect x="154" y="106" width="16" height="42" rx="5" fill="#3A2E2A"/>
    <path d="M30 70 Q30 34 80 30 L150 30 Q186 34 182 76 L180 112 Q150 126 104 120 Q60 126 34 112 Z" fill="#3A2E2A"/>
    <path d="M40 96 Q60 132 82 108 Q96 134 112 110 Q130 134 146 110 Q164 130 178 100 L180 112 Q150 126 104 120 Q60 126 34 112 Z" fill="#2E2421"/>
    <path d="M80 30 L150 30 Q170 32 176 50 Q140 40 90 44 Z" fill="#574741"/>
    <path d="M150 30 Q186 34 182 76 Q170 50 150 46 Z" fill="#F2ECE2"/>
    <ellipse cx="186" cy="62" rx="20" ry="22" fill="#3A2E2A"/>
    <path d="M176 44 Q172 26 186 20 Q182 32 186 42 Z" fill="#E9E1D0"/><path d="M196 46 Q206 30 200 18 Q192 30 192 44 Z" fill="#E9E1D0"/>
    <circle cx="194" cy="60" r="2.5" fill="#F2ECE2"/>
    <path d="M30 70 Q14 86 22 108" stroke="#2E2421" stroke-width="8" fill="none" stroke-linecap="round"/>`],

  ['sandbag', 100, 70, `
    <path d="M8 66 Q2 30 20 18 Q50 6 80 18 Q98 30 92 66 Z" fill="#C9B58A"/>
    <path d="M8 66 Q2 30 20 18 Q34 12 46 12 Q30 40 40 66 Z" fill="#A8946A"/>
    <path d="M34 16 Q50 6 66 16" stroke="#7E6C4A" stroke-width="5" fill="none"/>
    <path d="M30 40 Q50 46 72 40" stroke="#A8946A" stroke-width="3" fill="none"/>`],

  ['tyre_smooth', 128, 128, `
    <circle cx="64" cy="64" r="60" fill="#2A2A2D"/><circle cx="64" cy="64" r="52" fill="#38383C"/>
    <circle cx="64" cy="64" r="30" fill="#B9BEC4"/><circle cx="64" cy="64" r="22" fill="#8C9298"/><circle cx="64" cy="64" r="7" fill="#5F656B"/>`],
  ['tyre_tread', 128, 128, `
    <circle cx="64" cy="64" r="60" fill="#2A2A2D"/>
    ${Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2; const x = 64 + Math.cos(a) * 56, y = 64 + Math.sin(a) * 56;
      return `<rect x="${x - 7}" y="${y - 5}" width="14" height="10" fill="#18181A" transform="rotate(${a * 180 / Math.PI} ${x} ${y})"/>`; }).join('')}
    <circle cx="64" cy="64" r="46" fill="#38383C"/>
    <circle cx="64" cy="64" r="30" fill="#B9BEC4"/><circle cx="64" cy="64" r="22" fill="#8C9298"/><circle cx="64" cy="64" r="7" fill="#5F656B"/>`],
  ['tyre_chain', 128, 128, `
    <circle cx="64" cy="64" r="60" fill="#2A2A2D"/>
    ${Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2; const x = 64 + Math.cos(a) * 56, y = 64 + Math.sin(a) * 56;
      return `<rect x="${x - 7}" y="${y - 5}" width="14" height="10" fill="#18181A" transform="rotate(${a * 180 / Math.PI} ${x} ${y})"/>`; }).join('')}
    ${Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; const x = 64 + Math.cos(a) * 55, y = 64 + Math.sin(a) * 55;
      return `<ellipse cx="${x}" cy="${y}" rx="9" ry="4.5" fill="none" stroke="#D3D8DD" stroke-width="3.5" transform="rotate(${a * 180 / Math.PI + 90} ${x} ${y})"/>`; }).join('')}
    <circle cx="64" cy="64" r="44" fill="#38383C"/>
    <circle cx="64" cy="64" r="30" fill="#B9BEC4"/><circle cx="64" cy="64" r="22" fill="#8C9298"/><circle cx="64" cy="64" r="7" fill="#5F656B"/>`],
  ['grease', 110, 120, `
    <rect x="14" y="40" width="82" height="76" rx="8" fill="#2F6E8C"/>
    <rect x="14" y="40" width="30" height="76" rx="8" fill="#3E88A8"/>
    <rect x="24" y="62" width="62" height="30" rx="4" fill="#F2C230"/>
    <path d="M40 40 L48 12 L62 12 L70 40 Z" fill="#245870"/>
    <path d="M60 12 L92 0 L96 8 L64 20 Z" fill="#245870"/>
    <circle cx="96" cy="16" r="6" fill="#E3A73A"/>`],
  ['sandpile', 120, 70, `
    <path d="M4 68 Q30 14 60 10 Q92 14 116 68 Z" fill="#C9A66B"/>
    <path d="M4 68 Q30 14 60 10 Q44 36 50 68 Z" fill="#B08E56"/>
    ${[[40, 40], [70, 30], [82, 52], [56, 56], [30, 58]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#E0C48E"/>`).join('')}`],
];
