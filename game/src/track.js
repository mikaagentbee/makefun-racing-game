// Track geometry: builds a smooth closed loop from control points and
// answers "where on the track is this point?" for physics, AI and laps.
import { WORLD, TRACK_SCALE } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export class Track {
  constructor(def) {
    this.def = def;
    this.samples = []; // {x, y, angle, dist}
    const pts = def.points.map(([x, y]) => [x * TRACK_SCALE, y * TRACK_SCALE]);
    const n = pts.length;
    const perSeg = 34;
    let dist = 0;
    let prev = null;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      for (let k = 0; k < perSeg; k++) {
        const p = catmullRom(p0, p1, p2, p3, k / perSeg);
        if (prev) dist += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
        this.samples.push({ x: p[0], y: p[1], dist });
        prev = p;
      }
    }
    this.length = dist;
    // Tangent angle per sample.
    const m = this.samples.length;
    for (let i = 0; i < m; i++) {
      const a = this.samples[i];
      const b = this.samples[(i + 1) % m];
      a.angle = Math.atan2(b.y - a.y, b.x - a.x);
    }
  }

  // Nearest centreline sample to (x, y); returns {index, dist, lateral}.
  // lateral is signed: positive = left of the direction of travel.
  nearest(x, y) {
    let best = 0;
    let bestD = Infinity;
    const s = this.samples;
    for (let i = 0; i < s.length; i++) {
      const dx = s[i].x - x;
      const dy = s[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
    const smp = s[best];
    const nx = Math.cos(smp.angle + Math.PI / 2);
    const ny = Math.sin(smp.angle + Math.PI / 2);
    const lateral = (x - smp.x) * nx + (y - smp.y) * ny;
    return { index: best, dist: smp.dist, lateral, sample: smp };
  }

  // Point on the centreline `ahead` metres past distance `dist`.
  pointAt(dist, lateral = 0) {
    const d = ((dist % this.length) + this.length) % this.length;
    const s = this.samples;
    // Binary search over the monotonic dist field.
    let lo = 0;
    let hi = s.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (s[mid].dist < d) lo = mid + 1; else hi = mid;
    }
    const i = Math.max(0, lo - 1);
    const a = s[i];
    const b = s[(i + 1) % s.length];
    const span = (b.dist - a.dist) || 1;
    const t = Math.min(1, Math.max(0, (d - a.dist) / span));
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const ang = a.angle;
    const nx = Math.cos(ang + Math.PI / 2);
    const ny = Math.sin(ang + Math.PI / 2);
    return { x: x + nx * lateral, y: y + ny * lateral, angle: ang };
  }

  // Curvature ahead of `dist`: average turn rate over the next `look` metres.
  // Used by AI to brake early for corners.
  curvatureAhead(dist, look = 90) {
    const a = this.pointAt(dist).angle;
    const b = this.pointAt(dist + look).angle;
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d) / look;
  }

  isOffTrack(x, y) {
    const n = this.nearest(x, y);
    return Math.abs(n.lateral) > WORLD.roadHalfWidth;
  }

  // Start/finish line is at distance 0, across the road.
  startPose(slot = 0) {
    // Grid slots: two columns behind the line, rows far enough apart that
    // the cars (up to ~46 long) never overlap on the grid.
    const row = Math.floor(slot / 2);
    const col = slot % 2;
    const p = this.pointAt(-18 - row * 28, col === 0 ? -12 : 12);
    return { x: p.x, y: p.y, angle: p.angle };
  }
}
