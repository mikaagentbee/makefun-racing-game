// Rendering: draws the track, the cars, skid marks, sparks and speed lines
// on one canvas. No images, no fonts from the network — everything is drawn.
import { WORLD } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const skidMarks = []; // {x1,y1,x2,y2,life}
  const sparks = []; // {x,y,vx,vy,life}
  // The ground and the track never change during a race, so they are painted
  // once onto an offscreen world canvas and blitted each frame — a full
  // re-stroke of the 500-point track every frame is far too slow in software
  // rendering and wastes battery everywhere else.
  const WORLD_R = 950;
  const WORLD_SCALE = 1.5;
  let worldCanvas = null;
  return {
    ctx,
    skidMarks,
    sparks,
    buildWorld(track) {
      worldCanvas = document.createElement('canvas');
      worldCanvas.width = WORLD_R * 2 * WORLD_SCALE;
      worldCanvas.height = WORLD_R * 2 * WORLD_SCALE;
      const w = worldCanvas.getContext('2d');
      w.scale(WORLD_SCALE, WORLD_SCALE);
      w.translate(WORLD_R, WORLD_R);
      w.fillStyle = track.def.surface === 'harbor' ? '#3d6b35' : '#46682f';
      w.fillRect(-WORLD_R, -WORLD_R, WORLD_R * 2, WORLD_R * 2);
      // Mown patches: deterministic squares across the whole field.
      w.fillStyle = 'rgba(255,255,255,0.04)';
      for (let x = -WORLD_R; x < WORLD_R; x += 120) {
        for (let y = -WORLD_R; y < WORLD_R; y += 120) {
          if (((x * 7 + y * 13) >> 4 & 1) === 0) w.fillRect(x, y, 120, 120);
        }
      }
      this.drawTrack(w, track, 0);
    },
    resize(w, h) {
      canvas.width = w;
      canvas.height = h;
    },
    addSkid(car) {
      const bx = car.x - Math.cos(car.angle) * 14;
      const by = car.y - Math.sin(car.angle) * 14;
      const px = -Math.sin(car.angle);
      const py = Math.cos(car.angle);
      for (const side of [-7, 7]) {
        skidMarks.push({
          x1: bx + px * side, y1: by + py * side,
          x2: bx + px * side - Math.cos(car.angle) * car.speed * 0.03,
          y2: by + py * side - Math.sin(car.angle) * car.speed * 0.03,
          life: 1,
        });
      }
      if (skidMarks.length > 600) skidMarks.splice(0, skidMarks.length - 600);
    },
    addSparks(car) {
      for (let i = 0; i < 2; i++) {
        sparks.push({
          x: car.x - Math.cos(car.angle) * 16 + (Math.random() - 0.5) * 10,
          y: car.y - Math.sin(car.angle) * 16 + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 60,
          vy: (Math.random() - 0.5) * 60,
          life: 0.5,
        });
      }
    },
    draw(race, camera, time) {
      const { ctx } = this;
      const W = canvas.width;
      const H = canvas.height;
      const track = race.track;
      ctx.clearRect(0, 0, W, H);

      // Ground: flat fill behind the world canvas, then the pre-painted
      // world (grass + track) blitted from the visible region only, then
      // the dynamic layer (skids, cars, sparks).
      ctx.fillStyle = track.def.surface === 'harbor' ? '#3d6b35' : '#46682f';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2 - camera.x * camera.z, H / 2 - camera.y * camera.z);
      ctx.scale(camera.z, camera.z);
      if (worldCanvas) {
        // Visible world rect, clamped to the world canvas.
        const vx0 = Math.max(-950, camera.x - (W / 2) / camera.z - 10);
        const vy0 = Math.max(-950, camera.y - (H / 2) / camera.z - 10);
        const vx1 = Math.min(950, camera.x + (W / 2) / camera.z + 10);
        const vy1 = Math.min(950, camera.y + (H / 2) / camera.z + 10);
        ctx.drawImage(
          worldCanvas,
          (vx0 + 950) * WORLD_SCALE, (vy0 + 950) * WORLD_SCALE,
          (vx1 - vx0) * WORLD_SCALE, (vy1 - vy0) * WORLD_SCALE,
          vx0, vy0, vx1 - vx0, vy1 - vy0,
        );
      }
      this.drawSkids(ctx);
      this.drawCars(ctx, race, time);
      this.drawParticles(ctx);
      ctx.restore();

      // Speed lines at the screen edge when the player is flat out.
      const speed = race.player.speed * 3.6;
      if (speed > 150 && race.phase === 'racing') this.drawSpeedLines(ctx, W, H, speed);
    },
    drawTrack(ctx, track, time) {
      const s = track.samples;
      const n = s.length;
      // Asphalt ribbon.
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s[0].x, s[0].y);
      for (let i = 1; i < n; i++) ctx.lineTo(s[i].x, s[i].y);
      ctx.closePath();
      ctx.strokeStyle = '#3a3a40';
      ctx.lineWidth = WORLD.roadHalfWidth * 2;
      ctx.stroke();
      // Inner asphalt tint.
      ctx.strokeStyle = '#43434a';
      ctx.lineWidth = WORLD.roadHalfWidth * 2 - 10;
      ctx.stroke();
      // Edge lines.
      ctx.strokeStyle = '#e8e8e8';
      ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const p = s[i % n];
          const nx = Math.cos(p.angle + Math.PI / 2) * WORLD.roadHalfWidth * side;
          const ny = Math.sin(p.angle + Math.PI / 2) * WORLD.roadHalfWidth * side;
          if (i === 0) ctx.moveTo(p.x + nx, p.y + ny); else ctx.lineTo(p.x + nx, p.y + ny);
        }
        ctx.stroke();
      }
      // Centre dashes.
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([18, 26]);
      ctx.beginPath();
      ctx.moveTo(s[0].x, s[0].y);
      for (let i = 1; i < n; i++) ctx.lineTo(s[i].x, s[i].y);
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
      // Start/finish: checkered band across the road at distance 0 —
      // two squares long along the road, spanning the full road width.
      const p0 = track.pointAt(0);
      const nx = Math.cos(p0.angle + Math.PI / 2);
      const ny = Math.sin(p0.angle + Math.PI / 2);
      const sq = 6.5;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 8; c++) {
          const on = (r + c) % 2 === 0;
          ctx.fillStyle = on ? '#f5f5f5' : '#141414';
          const cx = p0.x + nx * (c * sq - 26) - Math.cos(p0.angle) * (r * sq - sq);
          const cy = p0.y + ny * (c * sq - 26) - Math.sin(p0.angle) * (r * sq - sq);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(p0.angle);
          ctx.fillRect(-sq / 2, -sq / 2, sq, sq);
          ctx.restore();
        }
      }
      void time;
    },
    drawSkids(ctx) {
      ctx.strokeStyle = 'rgba(20,20,20,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (const m of this.skidMarks) {
        ctx.moveTo(m.x1, m.y1);
        ctx.lineTo(m.x2, m.y2);
      }
      ctx.stroke();
    },
    drawCars(ctx, race, time) {
      for (const car of race.cars) this.drawCar(ctx, car, time, car.isPlayer);
    },
    drawCar(ctx, car, time, isPlayer) {
      const def = car.def;
      ctx.save();
      ctx.translate(car.x, car.y);
      // Soft shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(3, 5, 20, 11, car.angle, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(car.angle);
      const L = 34 * def.nose; // length
      const Wd = 17 * def.width; // width
      // Body: one path per car silhouette.
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.moveTo(L / 2, 0);
      ctx.lineTo(L * 0.32, -Wd / 2);
      ctx.lineTo(-L * 0.32, -Wd / 2);
      ctx.lineTo(-L / 2, -Wd * 0.32);
      ctx.lineTo(-L / 2, Wd * 0.32);
      ctx.lineTo(-L * 0.32, Wd / 2);
      ctx.lineTo(L * 0.32, Wd / 2);
      ctx.closePath();
      ctx.fill();
      // Cabin.
      ctx.fillStyle = def.dark;
      ctx.beginPath();
      ctx.roundRect(-L * 0.08, -Wd * 0.32, L * 0.3, Wd * 0.64, 4);
      ctx.fill();
      // Windshield.
      ctx.fillStyle = 'rgba(200,230,255,0.85)';
      ctx.beginPath();
      ctx.roundRect(L * 0.2, -Wd * 0.3, L * 0.08, Wd * 0.6, 2);
      ctx.fill();
      // Rear wing for winged cars.
      if (def.wing) {
        ctx.fillStyle = def.dark;
        ctx.fillRect(-L / 2 - 3, -Wd / 2 - 1, 4, Wd + 2);
      }
      // Headlights.
      ctx.fillStyle = '#fff8c0';
      ctx.fillRect(L / 2 - 2, -Wd / 2 + 2, 2, 3);
      ctx.fillRect(L / 2 - 2, Wd / 2 - 5, 2, 3);
      // Number plate on the roof.
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.number, -L * 0.02, 0);
      ctx.restore();
      // Player ring so the eye finds your car in the pack.
      if (isPlayer) {
        ctx.save();
        ctx.translate(car.x, car.y);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 26 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    },
    drawParticles(ctx) {
      for (const s of this.sparks) {
        ctx.fillStyle = `rgba(255,200,60,${Math.max(0, s.life * 2)})`;
        ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
      }
    },
    drawSpeedLines(ctx, W, H, speed) {
      const a = Math.min(0.5, (speed - 150) / 200);
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const y = ((i * 97 + Date.now() / 3) % H);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(26, y);
        ctx.moveTo(W, H - y);
        ctx.lineTo(W - 26, H - y);
        ctx.stroke();
      }
    },
    tickParticles(dt) {
      for (const s of this.sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
      }
      this.sparks = this.sparks.filter((s) => s.life > 0);
      for (const m of this.skidMarks) m.life -= dt * 0.05;
    },
  };
}
