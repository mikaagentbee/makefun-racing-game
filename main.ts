// Emberline Grand Prix — make.fun best-racing-game-20261202-2000 entry.
//
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request). This program hands it in: it copies game/ and
// screenshots/ from beside this file to the output directory and writes
// dossier.json, the summary the judge reads, with the vendored make.fun
// library (vendor/makefun-game.ts).
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

// Two tracks, three cars, a five-car field: Ember Ring (fast, flowing, one
// hairpin that rewards braking early) and Harbor Switchbacks (tight S-curves
// where grip wins); Falcon GT, Badger S and Kite R, each with its own
// silhouette and handling. Three laps, countdown start, lap counter, speed
// readout, live position, minimap and a checkered finish line.
const GAME_NAME = 'Emberline Grand Prix';
const SCREENSHOT_NAMES = ['1-cover.jpg', '2-start.jpg', '3-chase.jpg', '4-finish.jpg'];

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// --- pre-flight: fail loudly here, with a plain reason, instead of handing
// the grader a broken entry. These mirror the scorer's own caps
// (reference/gate.json) so a local run catches what the grader would refuse.
function preflight(root: string): string[] {
  const problems: string[] = [];
  const gameDir = join(root, 'game');
  const shotsDir = join(root, 'screenshots');
  const stat = (p: string) => {
    try {
      return lstatSync(p);
    } catch {
      return null;
    }
  };
  const gameStat = stat(gameDir);
  if (!gameStat || !gameStat.isDirectory()) {
    problems.push('game/ is missing or not a directory');
    return problems;
  }
  const indexStat = stat(join(gameDir, 'index.html'));
  if (!indexStat || !indexStat.isFile()) problems.push('game/index.html is missing');
  else if (indexStat.size > INDEX_HTML_MAX_BYTES) {
    problems.push(`game/index.html is ${indexStat.size} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }
  // Walk game/ once: count entries, sum bytes, flag over-long paths.
  let entries = 0;
  let totalBytes = 0;
  const walk = (dir: string, rel: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries++;
      if (Buffer.byteLength(relPath) > GAME_PATH_MAX_BYTES) {
        problems.push(`game/${relPath} is a path of ${Buffer.byteLength(relPath)} bytes (max ${GAME_PATH_MAX_BYTES})`);
      }
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full, relPath);
      else if (entry.isFile()) totalBytes += lstatSync(full).size;
      else problems.push(`game/${relPath} is a link or special file (game/ holds plain files only)`);
    }
  };
  walk(gameDir, '');
  if (entries > 993) problems.push(`game/ has ${entries} files and directories (max 993)`);
  if (totalBytes > 50331648) problems.push(`game/ files come to ${totalBytes} bytes (max 50331648)`);
  const shotsStat = stat(shotsDir);
  if (!shotsStat || !shotsStat.isDirectory()) {
    problems.push('screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > 4) problems.push(`screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > DOSSIER_MAX_BYTES) problems.push(`screenshots/${name} is ${bytes} bytes (max ${DOSSIER_MAX_BYTES})`);
      const head = readFileSync(join(shotsDir, name)).subarray(0, 8);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
    const missing = SCREENSHOT_NAMES.filter((n) => !shots.includes(n));
    if (missing.length > 0) problems.push(`screenshots/ is missing: ${missing.join(', ')}`);
  }
  return problems;
}

const problems = preflight(here);
if (problems.length > 0) {
  console.error(`${GAME_NAME}: will not hand in — ${problems.length} problem(s):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exitCode = 1;
} else {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }

  // The scorer's own caps: only text_max_bytes shapes the bytes; the others
  // refuse an entry the scorer would refuse.
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(`${GAME_NAME}: dossier written to ${join(out, 'dossier.json')}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at its first refusal; the pre-flight above already
    // names every problem a local run can fix, so print its words and exit 1.
    console.error(`${GAME_NAME}: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}
