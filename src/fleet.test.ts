import { describe, expect, it } from 'vitest';
import { approach, duty, hullGap } from './fleet';
import { DEG, createBoat, settleBoat, type Wind } from './sim';

const wind: Wind = { from: 0, strength: 1 }; // from the north

function boat(x: number, y: number, headingDeg: number, speed = 5) {
  const b = createBoat(x, y, headingDeg * DEG);
  settleBoat(b, wind);
  b.speed = speed;
  return b;
}

describe('who gives way', () => {
  it('port tack gives way to starboard tack', () => {
    const port = boat(-10, 0, 45); // wind over the left side
    const starboard = boat(10, 0, -45);
    expect(duty(port, starboard, wind)).toEqual({ giveWay: true, rule: 'tack' });
    expect(duty(starboard, port, wind)).toEqual({ giveWay: false, rule: 'tack' });
  });

  it('on the same tack, the windward boat gives way', () => {
    const upper = boat(0, 10, 110);
    const lower = boat(0, -10, 70);
    expect(duty(upper, lower, wind)).toEqual({ giveWay: true, rule: 'windward' });
    expect(duty(lower, upper, wind)).toEqual({ giveWay: false, rule: 'windward' });
  });

  it('a boat catching up from behind gives way', () => {
    const behind = boat(-20, 0, 90, 7);
    const front = boat(0, 0, 90, 3);
    expect(duty(behind, front, wind)).toEqual({ giveWay: true, rule: 'overtaking' });
    expect(duty(front, behind, wind)).toEqual({ giveWay: false, rule: 'overtaking' });
  });
});

describe('approach', () => {
  it('finds when two boats on a collision course will meet', () => {
    const a = boat(-20, 0, 90, 5);
    const b = boat(20, 0, -90, 5);
    const r = approach(a, b);
    expect(r.dist).toBeCloseTo(40);
    expect(r.time).toBeCloseTo(4);
    expect(r.closest).toBeCloseTo(0);
  });

  it('says boats sailing apart will not get closer', () => {
    const a = boat(-20, 0, -90, 5);
    const b = boat(20, 0, 90, 5);
    const r = approach(a, b);
    expect(r.time).toBe(0);
    expect(r.closest).toBeCloseTo(40);
  });
});

describe('hulls touching', () => {
  it('counts a bow touching another boat\'s side as a hit', () => {
    const across = boat(0, 0, 90); // lying east-west
    const into = boat(0, -4.2, 0); // pointing north at its middle, centres 4.2 apart
    expect(hullGap(into, across)).toBeLessThan(0);
  });

  it('counts boats in line, nose to tail, as a hit before their middles are close', () => {
    const front = boat(0, 6, 0);
    const back = boat(0, 0, 0);
    expect(hullGap(back, front)).toBeLessThan(0);
  });

  it('says two boats passing side by side with a gap are clear', () => {
    const a = boat(0, 0, 0);
    const b = boat(5, 0, 0);
    expect(hullGap(a, b)).toBeGreaterThan(1.5);
  });
});
