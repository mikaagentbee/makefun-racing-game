// HUD: the DOM overlay (lap, speed, position, timer, minimap) kept off the
// road, plus the menu and finish screens. The minimap draws the track shape
// so the circuit is recognisable at a glance.
import { WORLD, TRACKS, CARS } from './config.js';
import { kmh } from './physics.js';
import { playerPosition, formatTime, PHASE } from './race.js';

export function createHud() {
  const $ = (id) => document.getElementById(id);
  const els = {
    lap: $('hud-lap'), speed: $('hud-speed'), pos: $('hud-pos'),
    time: $('hud-time'), track: $('hud-track'), msg: $('hud-msg'),
    best: $('hud-best'), minimap: $('minimap'), menu: $('menu'),
    finish: $('finish'), finishRows: $('finish-rows'),
    countdown: $('countdown'), offroad: $('hud-offroad'),
    drift: $('hud-drift'),
  };
  const mm = els.minimap.getContext('2d');
  return {
    els,
    showMenu(trackIdx, carIdx) {
      els.menu.classList.remove('hidden');
      els.finish.classList.add('hidden');
      this.renderMenu(trackIdx, carIdx);
    },
    renderMenu(trackIdx, carIdx) {
      const t = TRACKS[trackIdx];
      const c = CARS[carIdx];
      $('menu-track').textContent = `${t.name} — ${t.tagline}`;
      $('menu-car').textContent = `${c.name} · ${c.blurb}`;
      $('menu-car-swatch').style.background = c.color;
    },
    hideMenu() { els.menu.classList.add('hidden'); },
    update(race, dt) {
      const p = race.player;
      els.lap.textContent = `LAP ${Math.min(p.lap, WORLD.lapCount)}/${WORLD.lapCount}`;
      els.speed.textContent = `${kmh(p)}`;
      els.pos.textContent = `P${playerPosition(race)}/5`;
      els.time.textContent = formatTime(race.time);
      els.best.textContent = `BEST ${formatTime(p.bestLap)}`;
      els.track.textContent = race.track.def.name;
      els.offroad.classList.toggle('hidden', !p.offTrack || race.phase !== PHASE.RACING);
      els.drift.classList.toggle('hidden', !p.drifting || race.phase !== PHASE.RACING);
      // Countdown digits.
      if (race.phase === PHASE.COUNTDOWN) {
        const n = Math.ceil(race.countdown);
        els.countdown.textContent = n > 0 ? String(n) : 'GO!';
        els.countdown.classList.remove('hidden');
      } else {
        els.countdown.classList.add('hidden');
      }
      // Centre message (LAP 2, GO!, FINISH!).
      if (race.message && race.time < race.messageUntil) {
        els.msg.textContent = race.message;
        els.msg.classList.remove('hidden');
      } else {
        els.msg.classList.add('hidden');
      }
      this.drawMinimap(race);
      void dt;
    },
    drawMinimap(race) {
      const track = race.track;
      const w = els.minimap.width;
      const h = els.minimap.height;
      mm.clearRect(0, 0, w, h);
      mm.fillStyle = 'rgba(10,14,10,0.72)';
      mm.fillRect(0, 0, w, h);
      // Fit the whole track into the box.
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const s of track.samples) {
        minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
        minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y);
      }
      const scale = Math.min((w - 16) / (maxX - minX), (h - 16) / (maxY - minY));
      const ox = (w - (maxX - minX) * scale) / 2 - minX * scale;
      const oy = (h - (maxY - minY) * scale) / 2 - minY * scale;
      const X = (x) => x * scale + ox;
      const Y = (y) => y * scale + oy;
      mm.beginPath();
      mm.moveTo(X(track.samples[0].x), Y(track.samples[0].y));
      for (const s of track.samples) mm.lineTo(X(s.x), Y(s.y));
      mm.closePath();
      mm.strokeStyle = '#d8d8d8';
      mm.lineWidth = 3;
      mm.stroke();
      // Start line tick.
      const st = track.pointAt(0);
      mm.strokeStyle = '#ffd23f';
      mm.lineWidth = 2;
      mm.beginPath();
      mm.moveTo(X(st.x) - 4, Y(st.y));
      mm.lineTo(X(st.x) + 4, Y(st.y));
      mm.stroke();
      // Cars as dots, player bigger and white-ringed.
      for (const car of race.cars) {
        mm.beginPath();
        mm.arc(X(car.x), Y(car.y), car.isPlayer ? 4 : 3, 0, Math.PI * 2);
        mm.fillStyle = car.def.color;
        mm.fill();
        if (car.isPlayer) {
          mm.strokeStyle = '#fff';
          mm.lineWidth = 1.5;
          mm.stroke();
        }
      }
    },
    showFinish(race) {
      els.finish.classList.remove('hidden');
      const rows = [...race.cars]
        .sort((a, b) => (a.finishTime || Infinity) - (b.finishTime || Infinity))
        .map((c, i) => {
          const t = c.finished ? formatTime(c.finishTime) : 'DNF';
          const name = c.isPlayer ? 'YOU' : c.name;
          return `<div class="frow"><span>${i + 1}</span><span class="dot" style="background:${c.def.color}"></span><span>${name}</span><span>${t}</span></div>`;
        }).join('');
      els.finishRows.innerHTML = rows;
    },
  };
}
