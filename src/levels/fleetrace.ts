// Level 12: Race day. The buoy race again, this time against three other yachts.

import { Fleet, RULE_WORDS, advice, createSailor, type Sailor } from '../fleet';
import type { Game, Mode } from '../game';
import { label } from '../render';
import { clamp, type Boat } from '../sim';
import { COURSE, clock } from './race';

const START = { x: 0, y: -62 };
const PLACES = ['first', 'second', 'third', 'fourth'];
const SHORT = ['1st', '2nd', '3rd', '4th'];

/** How far round the course a boat is, in world units. */
function progress(b: Boat, leg: number): number {
  let total = 0;
  let from = START;
  for (let i = 0; i < COURSE.length; i++) {
    const len = Math.hypot(COURSE[i].x - from.x, COURSE[i].y - from.y);
    if (i < leg) total += len;
    else if (i === leg) total += len - Math.hypot(COURSE[i].x - b.x, COURSE[i].y - b.y);
    from = COURSE[i];
  }
  return total;
}

export function fleetRaceLevel(): Mode {
  const fleet = new Fleet();
  const base = new Map<Sailor, number>();
  let index = 0;
  let timer = 0;
  let finished = false;

  const place = (g: Game) => {
    const mine = progress(g.boat, index);
    return 1 + fleet.sailors.filter((s) => s.done || progress(s.boat, s.leg) > mine).length;
  };

  return {
    start(g) {
      Object.assign(g.opts, { bay: true, starOverTarget: true, zoom: 56 });
      g.buoys = COURSE;
      g.target = COURSE[0];
      g.placeBoat(START.x, START.y, 50, 0.05);
      const rivals: [number, number, string, number][] = [
        // Everyone starts on the same tack, well apart, so the start is calm.
        [-36, 47, '#2f6fbd', 0.66],
        [-18, 47, '#2e9e5b', 0.72],
        [18, 47, '#8e44ad', 0.78],
      ];
      for (const [x, heading, color, pace] of rivals) {
        const s = fleet.add(createSailor(x, START.y, heading, COURSE, color, pace, false), g.wind);
        base.set(s, pace);
      }
      g.say(COURSE[0].title, COURSE[0].sub);
      g.callout('Go!');
    },

    update(g, dt) {
      if (finished) return;
      timer += dt;

      // Keep it a race: rivals ease off when well ahead and push on when behind.
      const mine = progress(g.boat, index);
      for (const s of fleet.sailors) {
        const gap = mine - progress(s.boat, s.leg);
        s.pace = clamp((base.get(s) ?? 0.7) + gap * 0.003, 0.45, 0.92);
      }

      for (const e of fleet.update(g, dt)) {
        if (e.type === 'start') {
          g.say(...advice(e.duty));
        } else if (e.type === 'clear') {
          if (e.close) {
            // Only just missed: nothing to praise, just back to the race.
            g.say(COURSE[index].title, COURSE[index].sub);
          } else {
            if (e.duty.giveWay) g.callout('Well kept clear!');
            g.say(e.duty.giveWay ? 'Well done, you kept clear!' : 'Good. They kept clear of you.');
          }
        } else {
          g.sound('bump');
          if (e.duty.giveWay) g.say('Crash! You had to give way.', RULE_WORDS[e.duty.rule]);
          else g.say('Bump! Mind the other boats.');
        }
      }

      const mark = COURSE[index];
      if (Math.hypot(mark.x - g.boat.x, mark.y - g.boat.y) > 8) return;
      index += 1;
      if (index < COURSE.length) {
        g.target = COURSE[index];
        g.callout(`Buoy ${index}!`);
        g.say(COURSE[index].title, COURSE[index].sub);
      } else {
        finished = true;
        g.target = null;
        const came = 1 + fleet.sailors.filter((s) => s.done).length;
        g.callout('Finish!');
        g.finish(came === 1 ? 3 : came === 2 ? 2 : 1, `You came ${PLACES[came - 1]}!`);
      }
    },

    draw(g, ctx) {
      const ui = g.input.layout.scale;
      const text = finished ? `⏱ ${clock(timer)}` : `⏱ ${clock(timer)}  ·  ${SHORT[place(g) - 1]} of 4`;
      label(ctx, text, g.w / 2, g.h - 104 * ui, 24 * ui);
    },
  };
}
