// Arcade car physics: one update shared by the player car and the AI cars.
// Speed is km/h internally converted to m/s; heading steers toward the
// velocity direction with a grip factor, so hard steering at speed slides
// the tail out — a drift you can see (skid marks) and feel (speed scrub).
import { WORLD } from './config.js';

export function makeCar(def, track, slot) {
  const pose = track.startPose(slot);
  return {
    def,
    x: pose.x, y: pose.y,
    angle: pose.angle,
    speed: 0, // m/s, forward along heading
    steer: 0,
    drifting: false,
    offTrack: false,
    progress: 0, // metres along centreline this lap
    lap: 1,
    lapStart: 0,
    finished: false,
    finishTime: 0,
    bestLap: Infinity,
    lastLap: 0,
    sector: 0,
    sawSector7: false,
    distance: undefined, // continuous metres travelled (set on first update)
    lastDist: undefined,
    totalProgress: 0, // laps completed * track length + progress
    skid: 0,
    wobble: 0,
  };
}

// steer: -1..1, throttle: 0..1, brake: 0..1, handbrake: bool. dt in seconds.
export function updateCar(car, input, dt, track) {
  const def = car.def;
  const top = def.topSpeed / 3.6;
  const onRoad = !track.isOffTrack(car.x, car.y);
  car.offTrack = !onRoad;

  // Longitudinal: accelerate, brake, drag, off-road drag.
  if (input.throttle > 0) car.speed += def.accel * input.throttle * dt * (1 - car.speed / (top * 1.06));
  if (input.brake > 0) car.speed -= def.brake * input.brake * dt;
  car.speed -= car.speed * 0.22 * dt; // rolling drag
  if (!onRoad) car.speed -= car.speed * 0.9 * dt; // gravel traps speed
  if (car.speed < 0) car.speed = 0;
  if (car.speed > top) car.speed = top;

  // Steering: sharper at low speed, and grip decides how fast the nose
  // follows the wheels. Low grip + hard steer = drift.
  const speedFactor = Math.min(1, car.speed / 18);
  const steerRate = 2.6 * speedFactor * def.grip;
  const targetSteer = input.steer * (input.handbrake ? 1.35 : 1);
  car.steer += (targetSteer - car.steer) * Math.min(1, 10 * dt);
  const turn = car.steer * steerRate * dt * (car.speed > 0.5 ? 1 : 0);
  car.angle += turn;

  // Drift: hard steer at speed with the handbrake, or a loose car pushed
  // past its grip. While drifting the car keeps most of its speed but
  // scrubs a little and leaves marks.
  const wantDrift = input.handbrake || (Math.abs(car.steer) > 0.82 && car.speed > 22 && def.grip < 1.05);
  car.drifting = wantDrift && car.speed > 12;
  if (car.drifting) {
    car.speed -= car.speed * 0.12 * dt;
    car.skid = Math.min(1, car.skid + dt * 4);
  } else {
    car.skid = Math.max(0, car.skid - dt * 3);
  }

  // Integrate position along the heading, with a sideways slide while drifting.
  const slide = car.drifting ? 0.35 : 0.06;
  const vx = Math.cos(car.angle) * car.speed;
  const vy = Math.sin(car.angle) * car.speed;
  const px = -Math.sin(car.angle) * car.speed * slide * car.steer;
  const py = Math.cos(car.angle) * car.speed * slide * car.steer;
  car.x += (vx + px) * dt;
  car.y += (vy + py) * dt;

  // Soft wall: the world is a big grass field; push back gently instead of
  // letting a car drive to infinity.
  const r = Math.hypot(car.x, car.y);
  if (r > 900) {
    car.x *= 900 / r;
    car.y *= 900 / r;
    car.speed *= 0.6;
  }

  // Track progress: continuous distance travelled, so lap crossings are
  // detected even though the centreline distance wraps at the start line.
  // progress stays in [0, length); distance grows without bound.
  const near = track.nearest(car.x, car.y);
  if (car.lastDist === undefined) {
    car.lastDist = near.dist;
    car.distance = near.dist - track.length; // grid sits just behind the line
  } else {
    let d = near.dist - car.lastDist;
    if (d > track.length / 2) d -= track.length;
    if (d < -track.length / 2) d += track.length;
    car.distance += d;
    car.lastDist = near.dist;
  }
  car.progress = near.dist;
  return near;
}

export function kmh(car) {
  return Math.round(car.speed * 3.6);
}
