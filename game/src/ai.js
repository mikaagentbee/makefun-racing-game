// AI driver: follows the racing line, brakes early for corners, and keeps
// the field close — a rubber band that pulls a straggler up and holds a
// runaway leader back, so the race stays a race for all three laps.
import { kmh } from './physics.js';

export function makeAiDriver(skill) {
  return { skill, wobble: 0 };
}

// Returns {steer, throttle, brake, handbrake} for one AI car.
export function driveAi(driver, car, track, race, playerTotal) {
  const near = track.nearest(car.x, car.y);
  const lookAhead = 26 + car.speed * 0.9;
  const target = track.pointAt(near.dist + lookAhead, driver.wobble);

  // Steering: aim at the look-ahead point.
  const dx = target.x - car.x;
  const dy = target.y - car.y;
  const wantAngle = Math.atan2(dy, dx);
  let diff = wantAngle - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.2));

  // Corner speed: the tighter the road ahead, the slower the target.
  // Braking EARLY is what keeps the AI on the road through the hairpin.
  const curve = track.curvatureAhead(near.dist, 110);
  const cornerSpeed = Math.max(11, 34 - curve * 340);
  const top = car.def.topSpeed / 3.6;

  // Rubber band: the leader is held back a touch, the tail is helped,
  // measured against the player's total progress so the pack never splits.
  const gap = playerTotal - car.totalProgress;
  let band = 1;
  if (gap > 60) band = 1.0 + Math.min(0.22, (gap - 60) / 900); // chasing: faster
  if (gap < -120) band = 1.0 - Math.min(0.14, (-gap - 120) / 1400); // leading: eased

  const targetSpeed = Math.min(top * driver.skill * band, cornerSpeed * 1.04);
  const throttle = car.speed < targetSpeed ? 1 : 0;
  const brake = car.speed > targetSpeed * 1.08 ? 0.9 : 0;
  // Wobble the line a little so AI cars don't drive in a perfect train.
  driver.wobble += (Math.sin(race.time * 0.7 + driver.skill * 40) * 2 - driver.wobble) * 0.02;
  return { steer, throttle, brake, handbrake: false };
}

export function aiSkill(index) {
  // Spread the four AI drivers: one quick, two mid, one steady.
  return [0.97, 0.93, 0.9, 0.86][index % 4];
}
