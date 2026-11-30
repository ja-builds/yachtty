// Pictures for the home screen, drawn with the same shapes and colours as the
// game itself: each one is a little round patch of sea seen from above.

const INK = '#24435c';
const ORANGE = '#e4572e'; // the player's boat
const BLUE = '#2f6fbd';
const GREEN = '#2e9e5b';
const PURPLE = '#8e44ad';

interface BoatLook {
  trim?: string;
  /** Boom angle in degrees: positive swings it to the boat's right. Omit for no sail. */
  boom?: number;
  /** Tiller angle in degrees. */
  tiller?: number;
  crew?: boolean;
}

const HULL =
  'M-.72-2.5Q0-2.68 .72-2.5C1.15-1.6 1.3-.2 1.05 2.5L-1.05 2.5C-1.3-.2-1.15-1.6-.72-2.5Z';

const n = (v: number) => +v.toFixed(2);

/** The dinghy from the game (see drawBoat in render.ts), as SVG. */
function boat(x: number, y: number, heading: number, scale: number, look: BoatLook = {}): string {
  const { trim = ORANGE, boom, tiller = 0, crew = true } = look;
  const th = (tiller * Math.PI) / 180;
  const side = boom === undefined ? 1 : Math.sign(boom) || 1;
  let s = `<g transform="translate(${x} ${y}) rotate(${heading}) scale(${scale})" stroke-linecap="round" stroke-linejoin="round" fill="none">`;
  s += `<path d="${HULL}" transform="translate(.25 .3)" fill="rgba(0,40,80,.22)"/>`;
  s += `<path d="M0 2.5L${n(-Math.sin(th) * 0.95)} ${n(2.5 + Math.cos(th) * 0.95)}" stroke="#6b4a2b" stroke-width=".24"/>`;
  s += `<path d="${HULL}" fill="#fff" stroke="${trim}" stroke-width=".26"/>`;
  s += `<path d="${HULL}" transform="scale(.74 .86)" fill="#e6eef4"/>`;
  s += `<path d="M-.95-.9H.95" stroke="#c3d0da" stroke-width=".3"/>`;
  s += `<path d="M0 2.5L${n(Math.sin(th) * 1.7)} ${n(2.5 - Math.cos(th) * 1.7)}" stroke="#b07a3f" stroke-width=".22"/>`;
  if (crew) {
    const sx = -side * 0.62;
    s += `<ellipse cx="${sx}" cy=".75" rx=".48" ry=".4" fill="#ff8a3d"/><circle cx="${sx}" cy=".75" r=".3" fill="${BLUE}"/>`;
  }
  if (boom !== undefined) {
    const a = (boom * Math.PI) / 180;
    const dx = Math.sin(a);
    const dy = Math.cos(a);
    const ex = dx * 3;
    const ey = -1.75 + dy * 3;
    // The sail bellies out to the side the boom is on.
    const cx = dx * 1.5 + dy * side * 0.9;
    const cy = -1.75 + dy * 1.5 - dx * side * 0.9;
    const sail = `M0-1.75Q${n(cx)} ${n(cy)} ${n(ex)} ${n(ey)}`;
    s += `<path d="M${n(dx * 2.1)} ${n(-1.75 + dy * 2.1)}L0 1.55" stroke="#f4f1e4" stroke-width=".09"/>`;
    s += `<path d="M0-1.75L${n(ex)} ${n(ey)}" stroke="#8a6a45" stroke-width=".16"/>`;
    s += `<path d="${sail}" stroke="rgba(40,70,100,.45)" stroke-width=".42"/>`;
    s += `<path d="${sail}" stroke="#fff" stroke-width=".3"/>`;
    s += `<circle cy="-1.75" r=".17" fill="#5b6b78"/>`;
  }
  return s + '</g>';
}

function starShape(x: number, y: number, r: number): string {
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5 - Math.PI / 2;
    const rr = k % 2 === 0 ? r : r * 0.45;
    pts.push(`${n(x + Math.cos(a) * rr)},${n(y + Math.sin(a) * rr)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="#ffd23f" stroke="#b8860b" stroke-width="${n(r * 0.12)}" stroke-linejoin="round"/>`;
}

function buoy(x: number, y: number, r: number, color: string): string {
  return (
    `<circle cx="${x + 0.9}" cy="${y + 1.1}" r="${r}" fill="rgba(0,40,80,.2)"/>` +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="rgba(0,0,0,.3)" stroke-width=".6"/>` +
    `<circle cx="${x}" cy="${y}" r="${n(r * 0.4)}" fill="rgba(255,255,255,.85)"/>`
  );
}

/** A dotted track across the water. */
function track(d: string): string {
  return `<path d="${d}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray=".1 3.6"/>`;
}

/** The chunky arrow from the wind dial, pointing the way the wind blows. */
function windArrow(x: number, y: number, turn: number, size: number, opacity = 0.9): string {
  return (
    `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" fill="rgba(255,255,255,${opacity})" ` +
    `d="M0-.78L.42-.12H.16V.72H-.16V-.12H-.42Z"/>`
  );
}

function ripples(...at: [number, number][]): string {
  return at
    .map(([x, y]) => `<path d="M${x} ${y}q2.5-2 5 0t5 0" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1.1" stroke-linecap="round"/>`)
    .join('');
}

function sea(inner: string): string {
  return (
    `<svg class="pic" viewBox="0 0 48 48" aria-hidden="true">` +
    `<rect width="48" height="48" fill="#37a1d4"/>${inner}</svg>`
  );
}

const BOXES = ['#ff5d5d', '#ffd23f', '#4fb0ff', '#7bd657', '#ff8a3d', '#c77dff'];

export const ICONS = {
  parts: sea(ripples([4, 12], [33, 41]) + boat(24, 25, 20, 6.2, { boom: 28 })),

  wind: sea(
    windArrow(11, 10, 90, 9, 0.75) +
      windArrow(30, 41, 90, 9, 0.75) +
      `<path d="M13 19.5C21 16 27 26 38 24.5 28 30 21 28 13 34.5Z" fill="#ff5d5d" stroke="#a82f2f" stroke-width=".9" stroke-linejoin="round"/>` +
      `<circle cx="13" cy="27" r="3.4" fill="#5b4636"/><circle cx="13" cy="27" r="1.7" fill="#c9a777"/>`,
  ),

  tiller: sea(
    ripples([3, 40], [34, 44]) +
      boat(24, 3, 0, 9.5, { tiller: 32, boom: undefined }) +
      // The tiller itself, made bold.
      `<path d="M24 26.75L32.6 13" stroke="#6b4a2b" stroke-width="3.4" stroke-linecap="round"/>` +
      `<path d="M24 26.75L32.6 13" stroke="#d9a05b" stroke-width="2" stroke-linecap="round"/>` +
      // The turn the boat makes: away from the tiller.
      `<path d="M38 43C30 46 18 45 11 38" fill="none" stroke="#ffd23f" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M9.2 35.6L16 37.6 10.6 42.4Z" fill="#ffd23f" stroke="#ffd23f" stroke-width="1.2" stroke-linejoin="round"/>`,
  ),

  mainsheet: sea(
    boat(17, 26, 0, 7, { boom: 52 }) +
      // The rope from the boom to the sailor's hand, made bold.
      `<path d="M28.6 17.9L17 36.8" stroke="#8a6a45" stroke-width="3.2" stroke-linecap="round"/>` +
      `<path d="M28.6 17.9L17 36.8" stroke="#ffd23f" stroke-width="1.9" stroke-linecap="round" stroke-dasharray="2.6 1.5"/>`,
  ),

  nogo: sea(
    `<path d="M24 34L5.5 10.4A30 30 0 0 1 42.5 10.4Z" fill="rgba(214,69,69,.5)" stroke="#d64545" stroke-width="1.2" stroke-linejoin="round"/>` +
      windArrow(24, 12, 180, 9) +
      boat(24, 34, 0, 3.6, { boom: 0 }),
  ),

  tacking: sea(
    windArrow(9, 10, 180, 8, 0.75) +
      track('M10 44L33 34 15 23 27 16') +
      boat(31, 13, 58, 3.3, { boom: 22 }),
  ),

  gybing: sea(
    windArrow(38, 10, 180, 8, 0.75) +
      track('M12 5Q38 14 27 30') +
      boat(23, 34, 223, 3.3, { boom: -68 }),
  ),

  giveway: sea(
    boat(14, 31, 45, 3.5, { boom: 22 }) +
      boat(35, 30, -45, 3.5, { boom: -22, trim: BLUE }) +
      // The red warning ring from the game, where the two would meet.
      `<circle cx="24.5" cy="12" r="5.2" fill="rgba(214,69,69,.35)" stroke="#d64545" stroke-width="1.4"/>` +
      `<path d="M24.5 9v3.6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><circle cx="24.5" cy="15" r=".9" fill="#fff"/>`,
  ),

  compass: sea(
    `<circle cx="24" cy="24" r="19" fill="rgba(255,255,255,.92)" stroke="rgba(36,67,92,.25)" stroke-width="1.2"/>` +
      `<path d="M24 14.5L26.7 24H21.3Z" fill="#d64545"/><path d="M24 33.5L26.7 24H21.3Z" fill="#9fb2c2"/>` +
      `<g font-family="ui-rounded,'SF Pro Rounded','Arial Rounded MT Bold',system-ui,sans-serif" font-weight="800" font-size="6.4" text-anchor="middle" fill="${INK}">` +
      `<text x="24" y="12.4" fill="#d64545">N</text><text x="37.4" y="26.3">E</text><text x="24" y="40.4">S</text><text x="10.6" y="26.3">W</text></g>`,
  ),

  race: sea(
    track('M19 30C26 24 38 28 40 17 41 8 29 6 25 13') +
      buoy(32, 17, 4.6, '#ff8a3d') +
      boat(14, 34, 50, 3.5, { boom: 24 }),
  ),

  traffic: sea(
    boat(14, 15, 115, 2.9, { boom: -40, trim: BLUE }) +
      boat(36, 17, 200, 2.9, { boom: 60, trim: GREEN }) +
      boat(20, 35, 25, 3.2, { boom: 24 }) +
      starShape(37, 36, 4.6),
  ),

  fleetrace: sea(
    buoy(39, 10, 4.4, '#ffd23f') +
      boat(13, 28, 52, 2.9, { boom: 22, trim: BLUE }) +
      boat(27, 39, 52, 2.9, { boom: 22, trim: PURPLE }) +
      boat(27, 21, 52, 3.1, { boom: 22 }),
  ),

  free: sea(
    `<path d="M0 39Q24 33 48 39V48H0Z" fill="#f3ddb0"/>` +
      `<path d="M0 39Q24 33 48 39" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.4"/>` +
      BOXES.map((c, i) => {
        const x = 9 + i * 5.4;
        const y = 41.2 - 1.6 * Math.sin((i + 0.5) * (Math.PI / 6));
        return `<rect x="${n(x)}" y="${n(y)}" width="3.9" height="3.6" rx=".6" fill="${c}" stroke="rgba(0,0,0,.25)" stroke-width=".4"/>`;
      }).join('') +
      ripples([4, 9]) +
      boat(21, 19, 62, 3.8, { boom: 26 }) +
      starShape(38, 12, 4.4) +
      starShape(40, 28, 3.2),
  ),
};

/** A star, the same as the ones collected on the water. */
export const STAR = `<svg class="star" viewBox="0 0 24 24" aria-hidden="true">${starShape(12, 12.6, 10.6)}</svg>`;

const SPEAKER = `<path d="M3.5 9.2h3.6l5.2-4.4v14.4l-5.2-4.4H3.5Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`;

export const SOUND_ON =
  `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">${SPEAKER}` +
  `<path d="M15.8 9a4.2 4.2 0 0 1 0 6M18.4 6.4a8 8 0 0 1 0 11.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

export const SOUND_OFF =
  `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">${SPEAKER}` +
  `<path d="M16 9.2l5 5.6M21 9.2l-5 5.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

/** The boat from the app icon, for the title. */
export const LOGO =
  `<svg class="logo" viewBox="8 6 48 52" aria-hidden="true">` +
  `<path d="M33 10v34H13z" fill="#fff"/><path d="M37 18v26h15z" fill="#ffd23f"/>` +
  `<path d="M10 48h44l-6 8H17z" fill="#e4572e"/><rect x="33" y="8" width="3" height="40" fill="#6b4a2b"/></svg>`;
