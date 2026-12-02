// Emberline Grand Prix — game configuration: tracks, cars and tuning.
// All numbers are the game's own design. Units: 1 world unit = 1 metre.
export const WORLD = {
  roadHalfWidth: 26,
  lapCount: 3,
  countdownMs: 3000,
};

// Two tracks that play differently: Ember Ring is fast and flowing with one
// hairpin that rewards braking early; Harbor Switchbacks is technical, a
// chain of S-curves where grip beats top speed.
// TRACK_SCALE shrinks the control points so a lap takes ~75 s, not ~100 s:
// three laps then run about four minutes, a proper arcade race length.
export const TRACK_SCALE = 0.78;
export const TRACKS = [
  {
    id: 'ember',
    name: 'EMBER RING',
    tagline: 'Fast and flowing — one hairpin decides it',
    // Closed loop of control points; Catmull-Rom smoothing in track.js.
    points: [
      [0, -420], [260, -410], [470, -330], [560, -160], [520, 40],
      [380, 130], [420, 300], [300, 430], [60, 430], [-160, 380],
      [-330, 430], [-520, 330], [-560, 120], [-470, -60], [-560, -240],
      [-420, -380],
    ],
    surface: 'ember',
  },
  {
    id: 'harbor',
    name: 'HARBOR SWITCHBACKS',
    tagline: 'Tight S-curves — grip wins here',
    points: [
      [0, -380], [180, -360], [300, -260], [240, -120], [380, -40],
      [480, 90], [360, 210], [420, 340], [220, 400], [40, 320],
      [-120, 400], [-300, 330], [-420, 200], [-300, 80], [-460, -40],
      [-380, -220], [-180, -300],
    ],
    surface: 'harbor',
  },
];

// Three cars told apart by silhouette, colour and handling.
export const CARS = [
  {
    id: 'falcon',
    name: 'FALCON GT',
    color: '#e5484d',
    dark: '#8f1d22',
    number: '7',
    // Long nose, rear wing: the fastest car, but loose in corners.
    nose: 1.35, width: 0.92, wing: true,
    topSpeed: 238, accel: 34, grip: 0.86, brake: 52,
    blurb: 'Top speed 238 · loose tail, rewards brave braking',
  },
  {
    id: 'badger',
    name: 'BADGER S',
    color: '#f5a524',
    dark: '#9a6206',
    number: '12',
    // Boxy, balanced: the all-rounder.
    nose: 1.05, width: 1.05, wing: false,
    topSpeed: 216, accel: 38, grip: 1.0, brake: 58,
    blurb: 'Top speed 216 · balanced, forgiving everywhere',
  },
  {
    id: 'kite',
    name: 'KITE R',
    color: '#2ec5b6',
    dark: '#0f6f66',
    number: '23',
    // Short and wide: grips hard, lower top speed.
    nose: 0.85, width: 1.18, wing: true,
    topSpeed: 202, accel: 42, grip: 1.18, brake: 64,
    blurb: 'Top speed 202 · sticks to the road, corners flat',
  },
];

export const AI_NAMES = ['VEX', 'MIRA', 'JUNO', 'ORIN'];
export const AI_COLORS = ['#7c5cff', '#ff7ab8', '#8ac926', '#ff9f1c'];
