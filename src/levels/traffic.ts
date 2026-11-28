// Level 11: Busy bay. Free sailing for stars, with other yachts to give way to.

import { Fleet, RULE_WORDS, advice, createSailor } from '../fleet';
import { starsForMistakes, type Game, type Mode } from '../game';
import { BUOYS } from '../world';

const GOAL = 6;

export function trafficLevel(): Mode {
  const fleet = new Fleet();
  let stars = 0;
  let index = 0;
  let crashes = 0;
  let finished = false;
  let title = 'Busy bay';
  let sub = `Collect ${GOAL} stars. Give way when you must!`;

  // Keep the star count on the end of whatever the banner is saying.
  const show = (g: Game, newTitle = title, newSub = sub) => {
    title = newTitle;
    sub = newSub;
    g.say(title, `${sub} ⭐ ${stars} of ${GOAL}`);
  };

  return {
    start(g) {
      Object.assign(g.opts, { bay: true, starOverTarget: true, zoom: 56 });
      g.buoys = BUOYS;
      g.target = BUOYS[0];
      g.placeBoat(0, 0, 90, 0.45);
      // Four yachts sailing back and forth across the way to the stars.
      fleet.add(createSailor(110, 20, -90, [{ x: -110, y: 30 }, { x: 110, y: 20 }], '#2f6fbd', 0.6), g.wind);
      fleet.add(createSailor(-100, -70, 90, [{ x: 90, y: -60 }, { x: -100, y: -70 }], '#2e9e5b', 0.55), g.wind);
      fleet.add(createSailor(40, -110, 45, [{ x: 40, y: 110 }, { x: 40, y: -110 }], '#8e44ad', 0.6), g.wind);
      fleet.add(createSailor(-50, 100, 180, [{ x: -40, y: -100 }, { x: -50, y: 100 }], '#f1c40f', 0.5), g.wind);
      show(g);
    },

    update(g, dt) {
      if (finished) return;

      for (const e of fleet.update(g, dt)) {
        if (e.type === 'start') {
          show(g, ...advice(e.duty));
        } else if (e.type === 'clear') {
          if (e.close) {
            // Only just missed: nothing to praise, just carry on.
            show(g, 'Busy bay', `Collect ${GOAL} stars. Give way when you must!`);
          } else if (e.duty.giveWay) {
            g.callout('Well kept clear!');
            show(g, 'Well done, you kept clear!', '');
          } else {
            show(g, 'Good. They kept clear of you.', '');
          }
        } else {
          g.sound('bump');
          if (e.duty.giveWay) {
            crashes += 1;
            show(g, 'Crash! You had to give way.', RULE_WORDS[e.duty.rule]);
          } else {
            show(g, 'Bump! Mind the other boats.', '');
          }
        }
      }

      const buoy = BUOYS[index];
      if (Math.hypot(buoy.x - g.boat.x, buoy.y - g.boat.y) < 7) {
        stars += 1;
        index = (index + 1) % BUOYS.length;
        g.target = BUOYS[index];
        g.callout('⭐ Star!');
        show(g);
        if (stars === GOAL) {
          finished = true;
          g.target = null;
          g.finish(starsForMistakes(crashes, 0, 2), 'Port gives way. Windward gives way. Overtaking gives way.');
        }
      }
    },
  };
}
