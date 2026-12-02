// Screenshot scenes: deterministic race states built from the game's own
// simulation, so every screenshot is a real render of the game running.
// ?shot=start  — cars on the grid, countdown "3"
// ?shot=cover  — lap 2, player on the finish straight at speed, pack close
// ?shot=chase  — Harbor Switchbacks hairpin, player drifting, sparks flying
// ?shot=finish — player crossing the line on lap 3, FINISH! banner
// ?autopilot=1 — the AI drives the player car (used for playtesting)
// ?speed=N     — run the physics N steps per frame (playtest fast-forward)
import { WORLD } from './config.js';
import { PHASE, startRace, stepRace } from './race.js';

function placeOnTrack(race, car, dist, lateral, speedKmh, lap) {
  const p = race.track.pointAt(dist, lateral);
  car.x = p.x;
  car.y = p.y;
  car.angle = p.angle;
  car.speed = speedKmh / 3.6;
  car.progress = dist;
  car.distance = (lap - 1) * race.track.length + dist;
  car.lastDist = dist;
  car.lap = lap;
  car.sector = 7;
  car.sawSector7 = true;
  car.totalProgress = (lap - 1) * race.track.length + dist;
  car.lapStart = 0;
}

export function applyShot(race, shot) {
  const track = race.track;
  const L = track.length;
  if (shot === 'start') {
    startRace(race);
    race.countdown = 2.99; // frozen near the top: shows "3"
    race.phase = PHASE.COUNTDOWN;
    return;
  }
  if (shot === 'cover') {
    // Player on the finish straight, 40 m before the line, lap 2, flat out,
    // with two rivals alongside and one just ahead — the whole game in one frame.
    race.phase = PHASE.RACING;
    race.time = 74.213;
    placeOnTrack(race, race.cars[0], L - 40, -8, 187, 2);
    placeOnTrack(race, race.cars[1], L - 18, 10, 181, 2);
    placeOnTrack(race, race.cars[2], L - 55, 8, 183, 2);
    placeOnTrack(race, race.cars[3], L - 90, -10, 179, 2);
    placeOnTrack(race, race.cars[4], L - 130, 6, 176, 2);
    race.cars.forEach((c) => { c.lapStart = 0; c.bestLap = 38.412; });
    race.player.bestLap = 38.412;
    race.message = '';
    return;
  }
  if (shot === 'chase') {
    // Mid-hairpin on Harbor: player drifting wide, sparks, two rivals inside.
    race.phase = PHASE.RACING;
    race.time = 51.802;
    const corner = L * 0.42;
    placeOnTrack(race, race.cars[0], corner, 14, 96, 2);
    race.cars[0].drifting = true;
    race.cars[0].angle += 0.35;
    placeOnTrack(race, race.cars[1], corner + 12, -6, 101, 2);
    placeOnTrack(race, race.cars[2], corner - 22, -12, 99, 2);
    placeOnTrack(race, race.cars[3], corner - 60, 10, 94, 2);
    placeOnTrack(race, race.cars[4], corner - 95, -8, 92, 2);
    race.cars.forEach((c) => { c.bestLap = 41.037; });
    race.message = '';
    return;
  }
  if (shot === 'finish') {
    // Final lap: player crossing the line first, FINISH! banner up.
    race.phase = PHASE.RACING;
    race.time = 118.447;
    placeOnTrack(race, race.cars[0], 6, -4, 204, WORLD.lapCount);
    race.cars[0].lap = WORLD.lapCount;
    race.cars[0].sector = 7;
    race.cars[0].finished = true;
    race.cars[0].finishTime = 118.447;
    race.cars[0].lastLap = 39.102;
    race.cars[0].bestLap = 38.412;
    placeOnTrack(race, race.cars[1], L - 26, 9, 198, WORLD.lapCount);
    placeOnTrack(race, race.cars[2], L - 48, -11, 196, WORLD.lapCount);
    placeOnTrack(race, race.cars[3], L - 71, 7, 193, WORLD.lapCount);
    placeOnTrack(race, race.cars[4], L - 96, -6, 191, WORLD.lapCount);
    // The pack crosses just behind the player, so the standings read full.
    [2.3, 4.1, 5.8, 7.2].forEach((gap, i) => {
      race.cars[i + 1].finished = true;
      race.cars[i + 1].finishTime = 118.447 + gap;
      race.cars[i + 1].lastLap = 39.102 + gap;
    });
    race.winner = race.cars[0];
    race.message = 'FINISH!';
    race.messageUntil = race.time + 30;
    race.phase = PHASE.FINISHED;
    return;
  }
  void stepRace;
}
