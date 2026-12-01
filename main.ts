// Bertahan di Rimba — entry for make.fun's "Make the best survival game" bounty.
//
// The game itself is plain static files: game/index.html is one self-contained
// page (canvas, no libraries, no network requests) and screenshots/ holds four
// real JPEG screenshots of it being played, the first by name being the cover.
//
// This program is the entrypoint the grader runs. It stages those two folders
// into the output directory and writes dossier.json there — the summary the
// judge reads — using the vendored make.fun library in vendor/makefun-game.ts
// (that file stays exactly as the kit handed it out; only this file is ours).
//
// Run it locally the way the grader would, with MAKEFUN_OUTPUT_DIR standing
// in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// and serve the game itself with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

// Where the game lives (this file's folder) and where the staged entry goes.
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty (from the kit's reference/gate.json).
// Only text_max_bytes changes the dossier's bytes; the rest mirror refusals
// the scorer would make anyway, so we check them up front and report them all.
const CAPS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

main();

function main(): void {
  // Stage the entry: a fresh copy of game/ and screenshots/ under OUT.
  mkdirSync(OUT, { recursive: true });
  cpSync(join(ROOT, 'game'), join(OUT, 'game'), { recursive: true });
  mkdirSync(join(OUT, 'screenshots'), { recursive: true });
  if (existsSync(join(ROOT, 'screenshots'))) {
    cpSync(join(ROOT, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });
  }

  // Our own pass over the staged files first, so a bad entry is reported in
  // full instead of stopping at the first thing buildDossier trips over.
  const problems = checkStagedEntry(OUT, CAPS);
  if (problems.length > 0) {
    fail(`dossier.json not written: the staged entry breaks ${problems.length} rule${problems.length === 1 ? '' : 's'}:`, problems);
    return;
  }

  try {
    writeFileSync(join(OUT, 'dossier.json'), buildDossier(OUT, CAPS));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at its first refusal; our own check above already
    // listed everything, so here we just pass its words along.
    fail(`dossier.json not written: buildDossier refused the entry: ${err.message}`, []);
  }
}

/** Print a failure to stderr and mark the run as failed. */
function fail(heading: string, lines: string[]): void {
  console.error(heading);
  for (const line of lines) console.error(`  ${line}`);
  process.exitCode = 1;
}

/** Numbers the way a person reads them: 50331648 -> "50,331,648". */
function pretty(n: number): string {
  return n.toLocaleString('en-US');
}

/**
 * Every rule the staged entry in `out` breaks, as one line each.
 * Walks game/ the way the dossier builder does (every file, directory and
 * link counts as an entry; file sizes are summed), then the screenshots.
 * Reads only directory listings and the first 8 bytes of each screenshot.
 */
function checkStagedEntry(out: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(out, 'game');
  const shotDir = join(out, 'screenshots');

  const isDir = (p: string): boolean => {
    try {
      return lstatSync(p).isDirectory();
    } catch {
      return false;
    }
  };
  const childrenOf = (p: string, shown: string): string[] => {
    try {
      return readdirSync(p);
    } catch {
      problems.push(`${shown} cannot be read`);
      return [];
    }
  };

  // --- game/ ---------------------------------------------------------------
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  if (!isDir(gameDir)) {
    problems.push('game/ is missing or not a directory (it holds the static files, with index.html at its root)');
  } else {
    let entries = 0;
    let totalBytes = 0;
    let indexBytes: number | undefined;
    let indexIsDir = false;
    const biggest: { rel: string; bytes: number }[] = [];
    const tooLong: string[] = [];
    const perTop = new Map<string, number>();

    // Depth-first walk with an explicit stack; `rel` is the path under game/.
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const dir = rel === '' ? gameDir : join(gameDir, rel);
      const shown = rel === '' ? 'game/' : `game/${rel}/`;
      for (const name of childrenOf(dir, shown)) {
        const childRel = rel === '' ? name : `${rel}/${name}`;
        const childPath = join(gameDir, childRel);
        if (Buffer.byteLength(childRel, 'utf8') > maxPath) {
          tooLong.push(`game/${childRel} is a path of ${pretty(Buffer.byteLength(childRel, 'utf8'))} bytes (max ${pretty(maxPath)})`);
        }
        entries++;
        const top = childRel.split('/')[0]!;
        if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
        let stat;
        try {
          stat = lstatSync(childPath);
        } catch {
          problems.push(`game/${childRel} disappeared while being read`);
          continue;
        }
        if (stat.isDirectory()) {
          if (childRel === 'index.html') indexIsDir = true;
          stack.push(childRel);
        } else if (stat.isFile()) {
          totalBytes += stat.size;
          biggest.push({ rel: childRel, bytes: stat.size });
          if (childRel === 'index.html') indexBytes = stat.size;
        } else {
          problems.push(`game/${childRel} is a link or special file (game/ holds plain files and directories only)`);
        }
      }
    }
    for (const line of tooLong.slice(0, 5)) problems.push(line);
    if (tooLong.length > 5) problems.push(`... and ${pretty(tooLong.length - 5)} more paths under game/ over ${pretty(maxPath)} bytes`);
    if (entries > maxEntries) {
      const busiest = [...perTop.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([top, count]) => `game/${top}/ (${pretty(count)})`);
      problems.push(
        `game/ has ${pretty(entries)} files and directories (max ${pretty(maxEntries)})` +
          (busiest.length > 0 ? `; the most in ${busiest.join(', ')}` : ''),
      );
    }
    if (totalBytes > maxBytes) {
      const largest = biggest
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((f) => `game/${f.rel} (${pretty(f.bytes)} bytes)`);
      problems.push(`game/'s files come to ${pretty(totalBytes)} bytes (max ${pretty(maxBytes)}); the largest: ${largest.join(', ')}`);
    }
    if (indexIsDir) problems.push('game/index.html is a directory, not the page');
    else if (indexBytes === undefined) problems.push('game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`game/index.html is ${pretty(indexBytes)} bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // --- screenshots/ --------------------------------------------------------
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotDir)) {
    problems.push('screenshots/ is missing or not a directory (it holds the PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const names = childrenOf(shotDir, 'screenshots/')
      .filter((name) => !name.startsWith('.') && isDir(join(shotDir, name)) === false)
      .sort();
    if (names.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
    if (names.length > maxShots) {
      problems.push(`screenshots/ has ${pretty(names.length)} files (max ${pretty(maxShots)}): ${names.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const path = join(shotDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      let size: number;
      try {
        size = lstatSync(path).size;
      } catch {
        problems.push(`screenshots/${name} disappeared while being read`);
        continue;
      }
      if (size > maxShotBytes) {
        problems.push(`screenshots/${name} is ${pretty(size)} bytes (max ${pretty(maxShotBytes)})`);
      }
      const head = readFileSync(path).subarray(0, 8);
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }

  return problems;
}
