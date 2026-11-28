// Other yachts on the water: who gives way to whom, and computer sailors that
// follow the same rules the player is learning.

import type { Game } from './game';
import {
  BOAT_LEN,
  DEG,
  MAX_SPEED,
  clamp,
  createBoat,
  idealSheet,
  settleBoat,
  stepBoat,
  wrapAngle,
  type Boat,
  type Wind,
} from './sim';
import { keepInBay } from './world';

export type Rule = 'tack' | 'windward' | 'overtaking';

export interface Duty {
  giveWay: boolean; // must this boat keep clear of the other one?
  rule: Rule; // the rule that decides it
}

const ahead = (b: Boat): [number, number] => [Math.sin(b.heading), Math.cos(b.heading)];

/** How far upwind a boat is. Bigger means nearer the wind. */
function upwind(b: Boat, wind: Wind): number {
  return b.x * Math.sin(wind.from) + b.y * Math.cos(wind.from);
}

/**
 * Must `me` keep clear of `other`?
 *   1. Opposite tacks: port gives way to starboard.
 *   2. Same tack, one boat behind the other: the one behind gives way.
 *   3. Same tack, side by side: the windward boat gives way.
 */
export function duty(me: Boat, other: Boat, wind: Wind): Duty {
  if (me.tack !== other.tack) return { giveWay: me.tack === -1, rule: 'tack' };

  if (Math.abs(wrapAngle(me.heading - other.heading)) < 70 * DEG) {
    const [ox, oy] = ahead(other);
    const [mx, my] = ahead(me);
    const meBehind = (me.x - other.x) * ox + (me.y - other.y) * oy < -BOAT_LEN * 0.8;
    const otherBehind = (other.x - me.x) * mx + (other.y - me.y) * my < -BOAT_LEN * 0.8;
    if (meBehind) return { giveWay: true, rule: 'overtaking' };
    if (otherBehind) return { giveWay: false, rule: 'overtaking' };
  }
  return { giveWay: upwind(me, wind) > upwind(other, wind), rule: 'windward' };
}

/** If both boats carry on as they are: how far apart now, how close they get, and when. */
export function approach(a: Boat, b: Boat): { dist: number; closest: number; time: number } {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const [ax, ay] = ahead(a);
  const [bx, by] = ahead(b);
  const vx = bx * b.speed - ax * a.speed;
  const vy = by * b.speed - ay * a.speed;
  const v2 = vx * vx + vy * vy;
  const time = v2 > 0.01 ? clamp(-(rx * vx + ry * vy) / v2, 0, 60) : 0;
  return { dist: Math.hypot(rx, ry), closest: Math.hypot(rx + vx * time, ry + vy * time), time };
}

// The boats are drawn bigger than life in these levels, so collisions are
// judged on the drawn hulls: each is a rounded bar along the boat's length.
const HULL_SCALE = 1.4;
const HULL_HALF = 1.45 * HULL_SCALE; // from the middle to each end of the bar
const HULL_RADIUS = 1.0 * HULL_SCALE;

/** Shortest distance between two line segments (a1-a2 and b1-b2). */
function segmentGap(
  a1x: number, a1y: number, a2x: number, a2y: number,
  b1x: number, b1y: number, b2x: number, b2y: number,
): number {
  const ux = a2x - a1x;
  const uy = a2y - a1y;
  const vx = b2x - b1x;
  const vy = b2y - b1y;
  const wx = a1x - b1x;
  const wy = a1y - b1y;
  const a = ux * ux + uy * uy;
  const b = ux * vx + uy * vy;
  const c = vx * vx + vy * vy;
  const d = ux * wx + uy * wy;
  const e = vx * wx + vy * wy;
  const den = a * c - b * b;
  let s = den > 1e-9 ? clamp((b * e - c * d) / den, 0, 1) : 0;
  let t = c > 1e-9 ? clamp((b * s + e) / c, 0, 1) : 0;
  s = a > 1e-9 ? clamp((b * t - d) / a, 0, 1) : 0;
  t = c > 1e-9 ? clamp((b * s + e) / c, 0, 1) : 0;
  return Math.hypot(wx + ux * s - vx * t, wy + uy * s - vy * t);
}

/** How much clear water there is between two hulls. Zero or less means touching. */
export function hullGap(a: Boat, b: Boat): number {
  const [ax, ay] = ahead(a);
  const [bx, by] = ahead(b);
  return (
    segmentGap(
      a.x - ax * HULL_HALF, a.y - ay * HULL_HALF, a.x + ax * HULL_HALF, a.y + ay * HULL_HALF,
      b.x - bx * HULL_HALF, b.y - by * HULL_HALF, b.x + bx * HULL_HALF, b.y + by * HULL_HALF,
    ) -
    2 * HULL_RADIUS
  );
}

// ------------------------------------------------------ computer sailors ----

export interface Sailor {
  boat: Boat;
  color: string;
  route: { x: number; y: number }[];
  loop: boolean; // go round again, or stop after the last mark
  leg: number; // which point of the route it is heading for
  done: boolean;
  pace: number; // 0..1, how fast it sails compared with the player's best
  side: 1 | -1; // which way it is zigzagging when beating upwind
  sinceTack: number;
  tackEvery: number;
  ignore: number; // seconds left before the player can "meet" this boat again
}

export function createSailor(
  x: number,
  y: number,
  headingDeg: number,
  route: { x: number; y: number }[],
  color: string,
  pace: number,
  loop = true,
): Sailor {
  const boat = createBoat(x, y, headingDeg * DEG);
  return {
    boat,
    color,
    route,
    loop,
    leg: 0,
    done: false,
    pace,
    side: headingDeg >= 0 && headingDeg < 180 ? 1 : -1,
    sinceTack: 0,
    ignore: 0,
    tackEvery: 7 + (Math.abs(Math.round(x + y)) % 5), // each boat a little different
  };
}

const CLOSE_HAULED = 47 * DEG;

/**
 * Sail one step. `clearOf` is a boat this sailor must give way to right now;
 * `hold` means keep a steady course because it has right of way.
 */
export function sailSailor(
  s: Sailor,
  wind: Wind,
  dt: number,
  bay: boolean,
  clearOf: Boat | null = null,
  hold = false,
): void {
  const b = s.boat;
  const mark = s.route[Math.min(s.leg, s.route.length - 1)];
  const dx = mark.x - b.x;
  const dy = mark.y - b.y;

  if (!s.done && Math.hypot(dx, dy) < 8) {
    s.leg += 1;
    if (s.leg >= s.route.length) {
      if (s.loop) s.leg = 0;
      else s.done = true;
    }
  }

  // Head for the mark, or zigzag if it is too close to the wind to point at.
  const bearing = Math.atan2(dx, dy);
  const off = wrapAngle(bearing - wind.from);
  let want = bearing;
  s.sinceTack += dt;
  if (Math.abs(off) < CLOSE_HAULED) {
    if (!hold && !clearOf) {
      const overstood = Math.abs(off) > 40 * DEG && Math.sign(off) !== s.side;
      if (overstood || (s.sinceTack > s.tackEvery && Math.abs(off) < 30 * DEG)) {
        s.side = s.side === 1 ? -1 : 1;
        s.sinceTack = 0;
      }
    }
    want = wind.from + s.side * CLOSE_HAULED;
  }

  let pace = s.done ? 0.3 : s.pace;
  if (clearOf) {
    // Giving way: slow right down, and pass behind the other boat if we can.
    pace *= 0.3;
    const [cx, cy] = ahead(clearOf);
    const behind = Math.atan2(clearOf.x - cx * 14 - b.x, clearOf.y - cy * 14 - b.y);
    if (Math.abs(wrapAngle(behind - wind.from)) > CLOSE_HAULED) want = behind;
  }

  const error = wrapAngle(want - b.heading);
  b.tiller += (clamp(-error * 2.5, -1, 1) - b.tiller) * (1 - Math.exp(-dt / 0.15));
  const trim = idealSheet(Math.abs(b.windAngle));
  b.sheet += clamp(trim - b.sheet, -1.2 * dt, 1.2 * dt);
  stepBoat(b, wind, dt);
  b.speed = Math.min(b.speed, MAX_SPEED * pace);
  if (bay) keepInBay(b);
}

// ------------------------------------------------------------ encounters ----

export type Meeting =
  | { type: 'start'; sailor: Sailor; duty: Duty }
  | { type: 'clear'; sailor: Sailor; duty: Duty; close: boolean } // close = only just missed
  | { type: 'crash'; sailor: Sailor; duty: Duty };

/**
 * Runs the other yachts and watches for the player meeting one of them.
 * Tells the level when a meeting starts, ends safely, or ends in a crash.
 */
export class Fleet {
  sailors: Sailor[] = [];
  /** The boat the player is meeting right now, and who must keep clear. */
  meeting: { sailor: Sailor; duty: Duty; closest: number } | null = null; // closest = least clear water so far
  private cooldown = 0;
  private rest = 0; // a moment after a crash when another one doesn't count

  add(s: Sailor, wind: Wind): Sailor {
    settleBoat(s.boat, wind);
    s.boat.sheet = idealSheet(Math.abs(s.boat.windAngle));
    s.boat.speed = MAX_SPEED * s.pace * 0.6;
    this.sailors.push(s);
    return s;
  }

  update(g: Game, dt: number): Meeting[] {
    const out: Meeting[] = [];
    const me = g.boat;
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.rest = Math.max(0, this.rest - dt);
    // Everyone steers round a boat that has stopped, whoever has right of way.
    const stopped = me.speed < 1.5;

    // Has the current meeting finished?
    if (this.meeting) {
      const a = approach(me, this.meeting.sailor.boat);
      this.meeting.closest = Math.min(this.meeting.closest, hullGap(me, this.meeting.sailor.boat));
      const passed = a.time < 0.15 && a.dist > 11;
      if (passed || a.dist > 75) {
        out.push({
          type: 'clear',
          sailor: this.meeting.sailor,
          duty: this.meeting.duty,
          close: this.meeting.closest < 1.5,
        });
        this.meeting = null;
        this.cooldown = 1.5;
      }
    }

    // Is a new one starting? Take the boat we would reach soonest.
    if (!this.meeting && this.cooldown === 0) {
      let soonest = 10; // seconds of warning
      let found: Sailor | null = null;
      for (const s of this.sailors) {
        if (s.ignore > 0) continue;
        const a = approach(me, s.boat);
        if (a.dist < 65 && a.time > 0.4 && a.time < soonest && a.closest < 8) {
          soonest = a.time;
          found = s;
        }
      }
      if (found) {
        this.meeting = { sailor: found, duty: duty(me, found.boat, g.wind), closest: 99 };
        out.push({ type: 'start', sailor: found, duty: this.meeting.duty });
      }
    }

    for (const s of this.sailors) {
      s.ignore = Math.max(0, s.ignore - dt);
      const met = this.meeting?.sailor === s ? this.meeting : null;
      // If the player has right of way, the other boat keeps clear; if not, it holds its course.
      const near = Math.hypot(s.boat.x - me.x, s.boat.y - me.y) < 22;
      const keepClear = (met && !met.duty.giveWay) || (stopped && near);
      sailSailor(s, g.wind, dt, g.opts.bay, keepClear ? me : null, !!met?.duty.giveWay && !stopped);
    }

    // The computer boats nudge apart rather than sail through each other.
    for (let i = 0; i < this.sailors.length; i++) {
      for (let j = i + 1; j < this.sailors.length; j++) {
        const a = this.sailors[i].boat;
        const b = this.sailors[j].boat;
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        if (d > 0.01 && d < 5) {
          const px = ((b.x - a.x) / d) * (5 - d) * 0.5;
          const py = ((b.y - a.y) / d) * (5 - d) * 0.5;
          a.x -= px;
          a.y -= py;
          b.x += px;
          b.y += py;
        }
      }
    }

    // Did the player hit anyone?
    for (const s of this.sailors) {
      if (hullGap(me, s.boat) > 0) continue;
      const d = Math.max(0.01, Math.hypot(s.boat.x - me.x, s.boat.y - me.y));
      const was = this.meeting?.sailor === s ? this.meeting.duty : duty(me, s.boat, g.wind);
      // Being run into while stopped is never the player's fault.
      const met = stopped ? { ...was, giveWay: false } : was;
      // Bounce apart and stop.
      const shove = Math.max(1.5, 9 - d);
      me.x -= ((s.boat.x - me.x) / d) * shove;
      me.y -= ((s.boat.y - me.y) / d) * shove;
      me.speed = 0;
      s.ignore = 8; // no fresh warning about the boat we just hit
      s.boat.speed *= 0.3;
      this.meeting = null; // a crash ends whatever meeting was going on, with no praise
      this.cooldown = 3;
      if (this.rest === 0) out.push({ type: 'crash', sailor: s, duty: met });
      this.rest = 2.5;
    }

    // What to draw: the boats, with a word over the one being met.
    g.others = this.sailors.map((s) => {
      const met = this.meeting?.sailor === s ? this.meeting.duty : null;
      return {
        boat: s.boat,
        color: s.color,
        tag: met ? (met.giveWay ? 'GIVE WAY' : 'Keeping clear') : '',
        alert: met ? (met.giveWay ? 'stop' : 'go') : '',
      };
    });
    return out;
  }
}

/** What to tell the player when a meeting starts. */
export function advice(d: Duty): [string, string] {
  if (d.rule === 'tack') {
    return d.giveWay
      ? ['Give way! You are on PORT tack.', 'The other boat is on starboard. Steer behind it, or slow down.']
      : ['Hold your course. You are on STARBOARD tack.', 'The other boat must keep clear of you.'];
  }
  if (d.rule === 'overtaking') {
    return d.giveWay
      ? ['Give way! You are catching up from behind.', 'Go around the boat in front.']
      : ['Hold your course. A boat is catching you up.', 'It must go around you.'];
  }
  return d.giveWay
    ? ['Give way! You are the WINDWARD boat.', 'You are nearer the wind. Steer behind it, or slow down.']
    : ['Hold your course. The other boat is nearer the wind.', 'It must keep clear of you.'];
}

/** The rule in a few words, for after a crash. */
export const RULE_WORDS: Record<Rule, string> = {
  tack: 'Port gives way to starboard.',
  windward: 'The windward boat gives way.',
  overtaking: 'The boat catching up gives way.',
};
