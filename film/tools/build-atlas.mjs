#!/usr/bin/env node
/**
 * build-atlas.mjs — builds the 3D presenter's sprite atlas (the only step that
 * needs Blender). Uses the `blender` binary when present, else the Blender
 * Python module (`pip install bpy`). Resumable: existing frames are skipped.
 *
 *   npm run atlas                       → build/figure3d (≈35 min on a laptop CPU)
 *   node tools/build-atlas.mjs --samples 8 --only idle,talk
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILM = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2).concat(['--out', 'build/figure3d']);
const samples = args.includes('--samples') ? [] : ['--samples', '4'];
const which = (c) => { const r = spawnSync('which', [c]); return r.status === 0; };
let r;
if (which('blender')) {
  r = spawnSync('blender', ['-b', '--python', 'blender/character_atlas.py', '--', ...args, ...samples], { cwd: FILM, stdio: 'inherit' });
} else {
  if (spawnSync('python3', ['-c', 'import bpy']).status !== 0) spawnSync('python3', ['-m', 'pip', 'install', '-q', 'bpy'], { stdio: 'inherit' });
  r = spawnSync('python3', ['blender/character_atlas.py', ...args, ...samples], { cwd: FILM, stdio: 'inherit' });
}
if (r.status === 0) console.log(`atlas ready: ${fs.readdirSync(path.join(FILM, 'build/figure3d')).length} clips`);
process.exit(r.status ?? 1);
