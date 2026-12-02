// Race state: countdown, laps, positions, timer and the finish.
// A lap only counts after the car has passed every sector in order, so
// cutting across the grass can never cheat a lap.
import { WORLD } from './config.js';
import { makeCar, updateCar } from './physics.js';
import { makeAiDriver, driveAi, aiSkill } from './ai.js';

export const PHASE = { MENU: 'menu', COUNTDOWN: 'countdown', RACING: 'racing', FINISHED: 'finished' };

export function createRace(track, playerDef, aiDefs) {
  const cars = [];
  const player = makeCar(playerDef, track, 0);
  player.isPlayer = true;
  player.name = 'YOU';
  cars.push(player);
  const drivers = [null];
  aiDefs.forEach((def, i) => {
    const car = makeCar(def, track, i + 1);
    car.isPlayer = false;
    car.name = def.name;
    cars.push(car);
    drivers.push(makeAiDriver(aiSkill(i)));
  });
  return {
    track,
    cars,
    player,
    drivers,
    phase: PHASE.MENU,
    countdown: 0,
    time: 0,
    message: '',
    messageUntil: 0,
    positions: cars.map((_, i) => i),
    winner: null,
    lapsDone: 0,
  };
}

export function startRace(race) {
  race.phase = PHASE.COUNTDOWN;
  race.countdown = WORLD.countdownMs / 1000;
  race.time = 0;
  race.cars.forEach((c) => {
    c.speed = 0;
    c.lap = 1;
    c.progress = 0;
    c.distance = undefined;
    c.lastDist = undefined;
    c.totalProgress = 0;
    c.sector = 0;
    c.sawSector7 = false;
    c.finished = false;
    c.finishTime = 0;
    c.bestLap = Infinity;
  });
}

function updatePositions(race) {
  race.positions = race.cars
    .map((c, i) => ({ i, score: c.finished ? 1e9 + (1e6 - c.finishTime) : c.totalProgress }))
    .sort((a, b) => b.score - a.score)
    .map((o) => o.i);
}

export function playerPosition(race) {
  return race.positions.indexOf(0) + 1;
}

// One fixed step of the race. `playerInput` is {steer, throttle, brake, handbrake}.
export function stepRace(race, playerInput, dt) {
  if (race.phase === PHASE.COUNTDOWN) {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.phase = PHASE.RACING;
      race.message = 'GO!';
      race.messageUntil = race.time + 0.9;
    }
    return;
  }
  if (race.phase !== PHASE.RACING) return;
  race.time += dt;

  const track = race.track;
  race.cars.forEach((car, idx) => {
    if (car.finished) return;
    const input = car.isPlayer
      ? playerInput
      : driveAi(race.drivers[idx], car, track, race, race.player.totalProgress);
    const prevDistance = car.distance;
    updateCar(car, input, dt, track);

    // Sector tracking: 8 sectors per lap, in order. A lap only counts after
    // the car has visited sector 7, so cutting the infield never scores.
    // sawSector7 is set only on an ordered transition INTO sector 7: the
    // grid sits behind the line in sector 7, and that must not count.
    const sector = Math.floor((car.progress / track.length) * 8);
    if (sector === (car.sector + 1) % 8) {
      car.sector = sector;
      if (sector === 7) car.sawSector7 = true;
    }
    // Lap line: continuous distance crossed a whole multiple of the length.
    if (Math.floor(car.distance / track.length) > Math.floor(prevDistance / track.length) && car.sawSector7) {
      car.lap += 1;
      car.lastLap = race.time - car.lapStart;
      if (car.lastLap < car.bestLap) car.bestLap = car.lastLap;
      car.lapStart = race.time;
      car.sector = 0;
      car.sawSector7 = false;
      if (car.isPlayer) {
        race.message = car.lap > WORLD.lapCount ? 'FINISH!' : `LAP ${car.lap}`;
        race.messageUntil = race.time + 1.4;
      }
      if (car.lap > WORLD.lapCount) {
        car.finished = true;
        car.finishTime = race.time;
        if (!race.winner) race.winner = car;
      }
    }
    car.totalProgress = (car.lap - 1) * track.length + car.progress;
  });

  updatePositions(race);
  if (race.player.finished && race.cars.every((c) => c.finished || race.time - c.finishTime > 0)) {
    // Finish when the player is done and the field has settled.
    if (race.cars.filter((c) => c.finished).length >= 3 || race.time > race.player.finishTime + 25) {
      race.phase = PHASE.FINISHED;
    }
  }
}

export function formatTime(t) {
  if (!isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}
