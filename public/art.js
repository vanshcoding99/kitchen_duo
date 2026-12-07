// Hand-drawn style illustrations for Kitchen Duo, as inline SVG strings.
// Every drawing is decorative, so each one is hidden from screen readers.
// Colours come from the palette in site.css so the art and the pages always match.

const INK = '#2a1a12';
const LINE = `stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;

function svg(viewBox, body, className = '') {
  return `<svg class="art ${className}" viewBox="${viewBox}" aria-hidden="true" focusable="false">${body}</svg>`;
}

// Two bowls leaning on each other: the two people sharing a kitchen.
export const LOGO = svg('0 0 64 48', `
  <path d="M4 20h30a15 15 0 0 1-30 0z" fill="#e8442e" ${LINE}/>
  <path d="M30 24h30a15 15 0 0 1-30 0z" fill="#f6b21b" ${LINE}/>
  <path d="M14 13c0-4 4-4 4-8M24 13c0-4 4-4 4-8" fill="none" ${LINE} class="steam"/>
  <path d="M40 17c0-4 4-4 4-8M50 17c0-4 4-4 4-8" fill="none" ${LINE} class="steam steam-late"/>
`, 'logo');

export const CHILI = svg('0 0 80 80', `
  <path d="M18 22c-2 22 10 44 46 48 4 0 6-4 2-6-24-8-32-22-34-40z" fill="#e8442e" ${LINE}/>
  <path d="M22 20c-2-6 2-12 10-12M18 22c4-4 10-4 14 2" fill="#2f7d4f" ${LINE}/>
  <path d="M28 34c2 10 8 18 18 24" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
`);

export const TOMATO = svg('0 0 80 80', `
  <circle cx="40" cy="44" r="28" fill="#e8442e" ${LINE}/>
  <path d="M40 18l6 8 9-3-5 8 8 4-10 2-8 6-8-6-10-2 8-4-5-8 9 3z" fill="#2f7d4f" ${LINE}/>
  <path d="M24 46a16 16 0 0 1 8-14" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>
`);

export const LEAF = svg('0 0 80 80', `
  <path d="M12 68C10 34 34 10 70 10c0 36-24 60-58 58z" fill="#4fae6b" ${LINE}/>
  <path d="M12 68L52 28M28 52h14M38 42V28" fill="none" ${LINE}/>
`);

export const GARLIC = svg('0 0 80 80', `
  <path d="M40 10c4 10 26 18 26 38 0 14-12 22-26 22S14 62 14 48c0-20 22-28 26-38z" fill="#fff6e9" ${LINE}/>
  <path d="M40 22c-6 12-10 28-4 46M40 22c6 12 10 28 4 46" fill="none" ${LINE}/>
  <path d="M36 72h8" ${LINE}/>
`);

export const LEMON = svg('0 0 80 80', `
  <circle cx="40" cy="40" r="28" fill="#f6b21b" ${LINE}/>
  <circle cx="40" cy="40" r="20" fill="#ffe08a" stroke="${INK}" stroke-width="2"/>
  <path d="M40 20v40M20 40h40M26 26l28 28M54 26L26 54" stroke="#f6b21b" stroke-width="3" stroke-linecap="round"/>
`);

export const ONION = svg('0 0 80 80', `
  <path d="M40 8c2 8 4 12 8 16 12 6 20 16 20 28 0 14-12 22-28 22S12 66 12 52c0-12 8-22 20-28 4-4 6-8 8-16z" fill="#c2577a" ${LINE}/>
  <path d="M40 26c-8 10-10 30-2 46M40 26c8 10 10 30 2 46" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
`);

export const SPOON = svg('0 0 80 80', `
  <ellipse cx="22" cy="22" rx="14" ry="10" transform="rotate(45 22 22)" fill="#f2c48d" ${LINE}/>
  <path d="M32 32l38 38" ${LINE} stroke-width="7"/>
  <path d="M32 32l38 38" stroke="#f2c48d" stroke-width="3" stroke-linecap="round"/>
`);

// The big pot in the hero, with curry, a ladle and animated steam.
export const POT = svg('0 0 320 260', `
  <path d="M110 70c0-16 18-16 18-32M160 66c0-18 20-18 20-36M210 70c0-16 18-16 18-32" fill="none" ${LINE} stroke-width="5" class="steam"/>
  <path d="M40 110h240c0 80-50 130-120 130S40 190 40 110z" fill="#e8442e" ${LINE} stroke-width="5"/>
  <ellipse cx="160" cy="110" rx="120" ry="22" fill="#f6b21b" ${LINE} stroke-width="5"/>
  <ellipse cx="160" cy="112" rx="96" ry="13" fill="#e97d1c"/>
  <circle cx="120" cy="108" r="7" fill="#fff6e9" ${LINE}/>
  <circle cx="190" cy="114" r="6" fill="#fff6e9" ${LINE}/>
  <circle cx="158" cy="104" r="5" fill="#fff6e9" ${LINE}/>
  <path d="M136 116c4-6 12-6 14 0M176 104c4-4 10-4 12 0" fill="#4fae6b" ${LINE}/>
  <path d="M40 120c-20 0-26 22-6 24M280 120c20 0 26 22 6 24" fill="none" ${LINE} stroke-width="5"/>
  <path d="M64 160c10 30 40 56 80 62" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="8" stroke-linecap="round"/>
  <path d="M228 30l-40 76" ${LINE} stroke-width="11"/>
  <path d="M228 30l-40 76" stroke="#f2c48d" stroke-width="5" stroke-linecap="round"/>
`, 'pot');

export const TROPHY = svg('0 0 80 80', `
  <path d="M22 12h36v18a18 18 0 0 1-36 0z" fill="#f6b21b" ${LINE}/>
  <path d="M22 18H10c0 12 6 18 14 18M58 18h12c0 12-6 18-14 18" fill="none" ${LINE}/>
  <path d="M36 48h8v10h-8zM26 58h28v10H26z" fill="#e8442e" ${LINE}/>
  <path d="M32 20v10" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/>
`);

export const FLAME = svg('0 0 80 80', `
  <path d="M40 6c4 16 24 22 24 44a24 24 0 0 1-48 0c0-12 8-18 12-26 2 8 6 10 8 10 0-10 0-18 4-28z" fill="#e8442e" ${LINE}/>
  <path d="M40 40c2 8 12 10 12 20a12 12 0 0 1-24 0c0-6 6-10 6-16 2 2 4 2 6-4z" fill="#f6b21b" ${LINE}/>
`);

export const CALENDAR = svg('0 0 80 80', `
  <rect x="10" y="16" width="60" height="54" rx="8" fill="#fff6e9" ${LINE}/>
  <path d="M10 30h60" ${LINE}/>
  <rect x="10" y="16" width="60" height="14" rx="6" fill="#2f7d4f" ${LINE}/>
  <path d="M24 10v12M56 10v12" ${LINE} stroke-width="5"/>
  <circle cx="26" cy="44" r="4" fill="#e8442e"/><circle cx="40" cy="44" r="4" fill="#f6b21b"/>
  <circle cx="54" cy="44" r="4" fill="#e8442e"/><circle cx="26" cy="58" r="4" fill="#f6b21b"/>
  <path d="M36 56l4 4 8-8" fill="none" ${LINE}/>
`);

export const BASKET = svg('0 0 80 80', `
  <path d="M22 34c0-14 8-22 18-22s18 8 18 22" fill="none" ${LINE}/>
  <circle cx="30" cy="30" r="8" fill="#e8442e" ${LINE}/>
  <path d="M40 30c4-10 14-12 20-10-2 8-10 12-20 10z" fill="#4fae6b" ${LINE}/>
  <circle cx="50" cy="32" r="7" fill="#f6b21b" ${LINE}/>
  <path d="M8 34h64l-8 34H16z" fill="#c98a4b" ${LINE}/>
  <path d="M24 44v14M40 44v14M56 44v14" ${LINE}/>
`);

export const SCALE = svg('0 0 80 80', `
  <circle cx="40" cy="44" r="26" fill="#fff6e9" ${LINE}/>
  <circle cx="40" cy="44" r="18" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="3 5"/>
  <path d="M40 44l10-12" ${LINE} stroke-width="4"/>
  <circle cx="40" cy="44" r="4" fill="#e8442e" ${LINE}/>
  <path d="M30 10h20v8H30z" fill="#f6b21b" ${LINE}/>
`);

export const CAMERA = svg('0 0 80 80', `
  <rect x="8" y="22" width="64" height="46" rx="10" fill="#2f7d4f" ${LINE}/>
  <path d="M26 22l6-10h16l6 10" fill="#2f7d4f" ${LINE}/>
  <circle cx="40" cy="45" r="14" fill="#fff6e9" ${LINE}/>
  <circle cx="40" cy="45" r="7" fill="#e8442e" ${LINE}/>
  <circle cx="60" cy="32" r="3" fill="#f6b21b"/>
`);

export const CHAI = svg('0 0 80 80', `
  <path d="M30 26c0-6 6-6 6-12M44 26c0-6 6-6 6-12" fill="none" ${LINE} class="steam"/>
  <path d="M14 32h44l-4 34a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" fill="#fff6e9" ${LINE}/>
  <path d="M17 40h38" stroke="#c98a4b" stroke-width="6"/>
  <path d="M58 40h6a8 8 0 0 1 0 16h-8" fill="none" ${LINE}/>
`);

const DISH_COLOURS = [
  ['#e97d1c', '#e8442e'],
  ['#f6b21b', '#2f7d4f'],
  ['#c2577a', '#f6b21b'],
  ['#d9531e', '#4fae6b'],
  ['#e8b84a', '#e8442e'],
  ['#9b4a2c', '#f6b21b'],
];
const BOWL_COLOURS = ['#2f7d4f', '#e8442e', '#3b6fd8', '#f6b21b', '#c2577a', '#2a1a12'];

function hash(text) {
  let value = 7;
  for (const char of String(text)) {
    value = (value * 31 + char.charCodeAt(0)) % 100003;
  }
  return value;
}

// A little illustrated plate for a recipe that has no photo. The same name always gets the same
// colours, and the category picks the shape: a cup for drinks, a rice mound for sides, else a bowl.
export function dishArt(name, category = '') {
  const seed = hash(name);
  const [food, garnish] = DISH_COLOURS[seed % DISH_COLOURS.length];
  const bowl = BOWL_COLOURS[(seed >> 3) % BOWL_COLOURS.length];
  const kind = String(category).toLowerCase();
  if (kind.includes('drink')) {
    return svg('0 0 120 120', `
      <circle cx="60" cy="60" r="56" fill="${garnish}" opacity=".18"/>
      <path d="M48 34c0-8 8-8 8-16M64 34c0-8 8-8 8-16" fill="none" ${LINE} class="steam"/>
      <path d="M30 42h56l-6 48a8 8 0 0 1-8 7H44a8 8 0 0 1-8-7z" fill="${bowl}" ${LINE}/>
      <ellipse cx="58" cy="42" rx="28" ry="6" fill="${food}" ${LINE}/>
      <path d="M86 52h6a10 10 0 0 1 0 20h-9" fill="none" ${LINE}/>
    `, 'dish');
  }
  if (kind.includes('side') || kind.includes('rice')) {
    return svg('0 0 120 120', `
      <circle cx="60" cy="60" r="56" fill="${garnish}" opacity=".18"/>
      <ellipse cx="60" cy="86" rx="46" ry="14" fill="${bowl}" ${LINE}/>
      <path d="M24 82c4-30 20-44 36-44s32 14 36 44z" fill="#fff6e9" ${LINE}/>
      <path d="M44 58l4 2M58 50l4 1M70 62l4 2M52 70l4 1M64 74l4 2M38 72l4 1" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M54 40c4-8 14-8 16-2-6 4-12 4-16 2z" fill="${garnish}" ${LINE}/>
    `, 'dish');
  }
  return svg('0 0 120 120', `
    <circle cx="60" cy="60" r="56" fill="${garnish}" opacity=".18"/>
    <path d="M44 30c0-8 8-8 8-16M64 30c0-8 8-8 8-16" fill="none" ${LINE} class="steam"/>
    <path d="M14 56h92c0 26-20 44-46 44S14 82 14 56z" fill="${bowl}" ${LINE}/>
    <ellipse cx="60" cy="56" rx="46" ry="12" fill="${food}" ${LINE}/>
    <circle cx="44" cy="54" r="5" fill="#fff6e9" ${LINE}/>
    <circle cx="70" cy="58" r="4" fill="#fff6e9" ${LINE}/>
    <path d="M54 50c3-5 10-5 12 0M78 50c3-4 8-4 10 0" fill="${garnish}" ${LINE}/>
    <path d="M26 72c6 12 16 18 28 20" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="5" stroke-linecap="round"/>
  `, 'dish');
}

export const INGREDIENTS = [CHILI, TOMATO, LEAF, GARLIC, LEMON, ONION];

// Fills every element marked data-art="NAME" with that drawing, so pages can place art in HTML.
export function placeArt(root = document) {
  const named = { LOGO, CHILI, TOMATO, LEAF, GARLIC, LEMON, ONION, SPOON, POT, TROPHY, FLAME, CALENDAR, BASKET, SCALE, CAMERA, CHAI };
  for (const slot of root.querySelectorAll('[data-art]')) {
    const drawing = named[slot.dataset.art];
    if (drawing && slot.childElementCount === 0) {
      slot.innerHTML = drawing;
      slot.setAttribute('aria-hidden', 'true');
    }
  }
}
