// Token Radar entrypoint (model radar-3). Node 22, standard library only.
//
// What this program does, in order:
//   1. reads the sealed DefiLlama snapshot (default /input/snapshot.json, or --input <file|dir>);
//   2. scores every pre-token protocol the snapshot records with the model in lib/model.ts;
//   3. writes the ranked board to board.json and the dashboard's data to data.js in the output dir;
//   4. copies this repository's dashboard/ and screenshots/ beside them;
//   5. re-reads the board it just wrote and verifies it against the gate's shape itself, so a board
//      the scorer would refuse fails here first, with the reason printed;
//   6. writes dossier.json last, with the vendored make.fun library, because the scorer rebuilds
//      the dossier from the finished output and compares it byte for byte.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));

// The scorer's caps, restated so the self-check below speaks the same numbers.
const DOSSIER_TEXT_MAX = 65_536;
const SHOT_LIMITS = { max: 4, max_bytes: 524_288 };
const DASH_LIMITS = { max_files: 400, max_bytes: 4_194_304 };
const SHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** One command-line value: --name value, or --name=value, or the fallback when absent. */
function readArg(name: string, fallback: string): string {
  const flag = `--${name}`;
  const at = process.argv.indexOf(flag);
  if (at >= 0 && process.argv[at + 1] !== undefined) return process.argv[at + 1]!;
  const joined = process.argv.find((a) => a.startsWith(`${flag}=`));
  return joined === undefined ? fallback : joined.slice(flag.length + 1);
}

/** Where the snapshot lives: the argument may name the file itself or the directory holding it. */
function snapshotPath(): string {
  const given = readArg('input', '/input');
  const file = given.endsWith('.json') ? given : join(given, 'snapshot.json');
  if (!existsSync(file)) {
    process.stderr.write(`token radar: no snapshot at ${file}: pass --input <snapshot.json|directory> or mount the sealed /input\n`);
    process.exit(2);
  }
  return file;
}

/** Copy a directory's regular files into place, skipping dotfiles; returns the names copied. */
function copyPlainFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const names: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const src = join(from, name);
    if (!statSync(src).isFile()) continue;
    copyFileSync(src, join(to, name));
    names.push(name);
  }
  return names;
}

const outDir = readArg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const snapshot = parseSnapshot(readFileSync(snapshotPath(), 'utf8'));
const { board, radar } = buildRadar(snapshot);

// Refuse early, in this program's own voice, when the model ever writes a board the gate refuses.
const issue = boardIssue(board, snapshot);
if (issue !== null) {
  process.stderr.write(`token radar: the model wrote a board the gate refuses: ${issue}\n`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(outDir, 'data.js'), dataScript(radar));
copyPlainFiles(join(repoRoot, 'dashboard'), join(outDir, 'dashboard'));

const shots = copyPlainFiles(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'}: hand in 3, the board, a detail view and a filtered view\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!SHOT_NAME.test(name)) {
    process.stderr.write(`token radar: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`);
    process.exit(1);
  }
}

// Self-verification: the board on disk, not the board in memory, is what the scorer reads, so the
// file is parsed back and its headline figures are the ones this program reports.
const written = JSON.parse(readFileSync(join(outDir, 'board.json'), 'utf8')) as { rows: { slug: string; implied_value_usd: number }[] };
const covered = snapshot.watchlist.filter((s) => written.rows.some((r) => r.slug === s)).length;
const top = written.rows[0];
const bottom = written.rows[written.rows.length - 1];
const c = radar.counts;

// The dossier is written last: the scorer rebuilds it from this output and compares bytes.
writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, { text_max_bytes: DOSSIER_TEXT_MAX, screenshots: SHOT_LIMITS, dashboard: DASH_LIMITS }),
);

process.stdout.write(
  `token radar: ${c.protocols} protocols read, ${c.pre_token} of them pre-token, ${snapshot.watchlist.length} on the watchlist\n` +
    `token radar: board of ${board.length} rows (${c.watchlist} watchlist, ${c.early} early finds, ${c.watch} watched), watchlist coverage ${covered}/${snapshot.watchlist.length}, ${c.live} live tokens set aside\n` +
    `token radar: implied values run from $${top?.implied_value_usd.toLocaleString('en-US')} (${top?.slug}) down to $${bottom?.implied_value_usd.toLocaleString('en-US')} (${bottom?.slug})\n` +
    `token radar: wrote board.json, data.js, dashboard/, screenshots/ (${shots.length} images) and dossier.json to ${outDir}\n`,
);
