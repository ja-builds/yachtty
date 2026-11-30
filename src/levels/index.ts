import type { LevelDef } from '../game';
import { ICONS } from '../icons';
import { compassLevel } from './compass';
import { fleetRaceLevel } from './fleetrace';
import { freeSail } from './freesail';
import { giveWayLevel } from './giveway';
import { gybingLevel } from './gybing';
import { mainsheetLevel } from './mainsheet';
import { noGoLevel } from './nogo';
import { partsLevel } from './parts';
import { raceLevel } from './race';
import { tackingLevel } from './tacking';
import { tillerLevel } from './tiller';
import { trafficLevel } from './traffic';
import { windLevel } from './wind';

export const LEVELS: LevelDef[] = [
  { id: 'parts', title: 'Meet the boat', blurb: 'Learn the parts of a dinghy.', icon: ICONS.parts, make: partsLevel },
  { id: 'wind', title: 'Find the wind', blurb: 'Spot where the wind is coming from.', icon: ICONS.wind, make: windLevel },
  { id: 'tiller', title: 'Steer with the tiller', blurb: 'Push left to go right!', icon: ICONS.tiller, make: tillerLevel },
  { id: 'mainsheet', title: 'The mainsheet', blurb: 'Pull in to go, let out to slow.', icon: ICONS.mainsheet, make: mainsheetLevel },
  { id: 'nogo', title: 'The no-go zone', blurb: 'Close hauled, reach and run.', icon: ICONS.nogo, make: noGoLevel },
  { id: 'tacking', title: 'Tacking', blurb: 'Zigzag up into the wind.', icon: ICONS.tacking, make: tackingLevel },
  { id: 'gybing', title: 'Gybing', blurb: 'Turn with the wind behind. Duck!', icon: ICONS.gybing, make: gybingLevel },
  { id: 'giveway', title: 'Who gives way', blurb: 'Port, starboard and keeping clear.', icon: ICONS.giveway, make: giveWayLevel },
  { id: 'compass', title: 'Compass', blurb: 'Steer north, east, south and west.', icon: ICONS.compass, make: compassLevel },
  { id: 'race', title: 'Buoy race', blurb: 'Put it all together against the clock.', icon: ICONS.race, make: raceLevel },
  { id: 'traffic', title: 'Busy bay', blurb: 'Collect stars and give way to other yachts.', icon: ICONS.traffic, make: trafficLevel },
  { id: 'fleetrace', title: 'Race day', blurb: 'Race three other yachts round the buoys.', icon: ICONS.fleetrace, make: fleetRaceLevel },
];

export const FREE_SAIL: LevelDef = {
  id: 'free',
  title: 'Free sail',
  blurb: 'Sail around the bay and collect stars.',
  icon: ICONS.free,
  make: freeSail,
};

/** Levels still to be built, shown greyed out on the home screen. */
export const COMING_SOON: string[] = [];
