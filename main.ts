// Token Radar: a working token-radar-01 entry (Node 22, standard library only).
//
// The program reads the sealed snapshot from /input/snapshot.json (or --input <file|dir>), fits its
// own value model from the snapshot's live-token peers and tests the fit held-out twice
// (lib/model.ts), scores every rankable pre-token protocol, writes the ranked board to
// /output/board.json, and copies this repository's dashboard/ and screenshots/ to /output. Last, it
// writes /output/dossier.json, the summary the judge reads, with the vendored make.fun library.
//
// The dashboard is a static page, no framework and no network: dashboard/index.html, dashboard/app.css
// and dashboard/app.js read /output/data.js, which this program writes from the same board.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input kit/token-radar-01-kit/input/snapshot.json

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

/** The scorer's own caps (reference/gate.json): the text cap shapes the bytes, the rest refuse. */
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** --name <value> out of the arguments, or the fallback. */
function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const withEquals = process.argv.find((a) => a.startsWith(`--${name}=`));
  return withEquals === undefined ? fallback : withEquals.slice(name.length + 3);
}

const inputArg = arg('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`token radar: no snapshot at ${inputFile}: pass --input <snapshot.json|directory> or mount the sealed /input\n`);
  process.exit(2);
}
const out = arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const snapshot = parseSnapshot(readFileSync(inputFile, 'utf8'));
const { board, radar, fit } = buildRadar(snapshot);
const issue = boardIssue(board, snapshot);
if (issue !== null) {
  process.stderr.write(`token radar: the model wrote a board the gate refuses: ${issue}\n`);
  process.exit(1);
}
if (radar.total_accounted !== snapshot.protocols.length) {
  process.stderr.write(`token radar: accounted for ${radar.total_accounted} of ${snapshot.protocols.length} protocols: the board must account for every one\n`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(out, 'data.js'), dataScript(radar));

/** Copy one directory's regular files into `to`, skipping names that start with a dot. */
function copyFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    copyFileSync(path, join(to, name));
    copied.push(name);
  }
  return copied;
}

copyFiles(join(here, 'dashboard'), join(out, 'dashboard'));
const shots = copyFiles(join(here, 'screenshots'), join(out, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'}: hand in 3, the board, a detail view and a filtered view\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!IMAGE_NAME.test(name)) {
    process.stderr.write(`token radar: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`);
    process.exit(1);
  }
}

/** The SHA-256 of a file's bytes, for the byte-for-byte check below. */
function sha256(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

/** Refuse to hand in a copy that is not byte-for-byte the file it came from. */
function verifyCopy(from: string, to: string): void {
  if (sha256(from) !== sha256(to)) {
    process.stderr.write(`token radar: ${to} is not byte-identical to ${from}: the copy failed\n`);
    process.exit(1);
  }
}
for (const name of ['index.html', 'app.css', 'app.js']) verifyCopy(join(here, 'dashboard', name), join(out, 'dashboard', name));
for (const name of shots) verifyCopy(join(here, 'screenshots', name), join(out, 'screenshots', name));

// Re-read what was written and check it, rather than trusting the write: the board on disk must
// be the board the model scored, with every watchlist slug, and data.js must be the same script.
const written = JSON.parse(readFileSync(join(out, 'board.json'), 'utf8')) as { rows?: unknown[] };
if (!Array.isArray(written.rows) || written.rows.length !== board.length) {
  process.stderr.write(`token radar: board.json on disk holds ${Array.isArray(written.rows) ? written.rows.length : 'no'} rows, not ${board.length}\n`);
  process.exit(1);
}
const writtenSlugs = new Set((written.rows as { slug: string }[]).map((r) => r.slug));
const missingOnDisk = snapshot.watchlist.filter((s) => !writtenSlugs.has(s));
if (missingOnDisk.length > 0) {
  process.stderr.write(`token radar: board.json on disk misses watchlist slugs: ${missingOnDisk.slice(0, 5).join(', ')}\n`);
  process.exit(1);
}
if (readFileSync(join(out, 'data.js'), 'utf8') !== dataScript(radar)) {
  process.stderr.write('token radar: data.js on disk is not the script the board was built from\n');
  process.exit(1);
}

// The dossier is written last: the scorer rebuilds it from this /output and compares bytes.
// Rebuild it in memory and refuse to hand in a dossier that is not byte-for-byte the rebuild.
const dossierPath = join(out, 'dossier.json');
const dossierWritten = buildDossier(out, { text_max_bytes: TEXT_MAX_BYTES, screenshots: SCREENSHOT_CAPS, dashboard: { max_files: 400, max_bytes: 4_194_304 } });
writeFileSync(dossierPath, dossierWritten);
if (!readFileSync(dossierPath).equals(Buffer.from(buildDossier(out, { text_max_bytes: TEXT_MAX_BYTES, screenshots: SCREENSHOT_CAPS, dashboard: { max_files: 400, max_bytes: 4_194_304 } })))) {
  process.stderr.write('token radar: dossier.json on disk is not the dossier the library rebuilds from this output\n');
  process.exit(1);
}

const verdicts = { Farm: 0, Marginal: 0, Skip: 0 };
for (const r of board) verdicts[r.farm_verdict.verdict]++;
process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} rows scored (${radar.early_size} early, ${radar.above_floor_size} above the floor, ${radar.live_size} live set aside, ${radar.excluded_size} set aside with reasons)\n` +
    `token radar: model ${radar.model_version} fitted on ${fit.peers} live peers: implied = ${radar.model.base_coeff} x TVL^${radar.model.tvl_exponent} x growth x maturity; held-out mean log-RMSE fitted ${fit.fitted_mean_log_rmse} vs house ${fit.house_mean_log_rmse}\n` +
    `token radar: farm verdicts: ${verdicts.Farm} Farm, ${verdicts.Marginal} Marginal, ${verdicts.Skip} Skip\n` +
    `token radar: wrote ${join(out, 'board.json')}, ${join(out, 'data.js')}, ${join(out, 'dashboard')} (3 files), ${join(out, 'screenshots')} (${shots.length} images) and ${join(out, 'dossier.json')}\n` +
    `token radar: verified ${board.length} rows on disk, ${3 + shots.length} copied files byte-identical\n`,
);
