// news-image-20261129 — "Sunday 29 November 2026 World Frontpage".
//
// One image, 35 dated stories, 8 regions. The front page leads with
// Spain's snap election (PP + Vox win a majority, Sanchez concedes),
// then Gaza (pilot stabilization force approved, unity talks collapse)
// and the Strait of Hormuz (third tanker mined, IRGC sea drone
// destroyed). Ten cards, a UTC timeline, 22 more dated briefs, and a
// DATE CHECK footer naming what was deliberately left out.
//
// The picture was drawn beforehand (Python + Pillow, flat colours,
// DejaVu type) into entry.png next to this file. This program has one
// job: copy that verified picture to $MAKEFUN_OUTPUT_DIR/entry.png
// (or /output/entry.png when unset) and prove the copy is
// byte-identical — and that the bundled picture itself is still the
// exact one that was verified (its sha256 is pinned below, so any
// accidental edit to entry.png fails loudly instead of shipping).
// No network, no arguments, same bytes on every run.
//
// Date discipline (from research-2026-11-29.md): every story happened
// or was first reported on Sunday 29 Nov 2026. Excluded on purpose:
// Taiwan local elections (28 Nov), MSF Gaza strike (28 Nov), Kunar
// depot blast (28 Nov), Russia's "1,246 drones" claim (28 Nov),
// Reagan wingtip collision (28 Nov), Duterte ICC plea (30 Nov).
// Russia's "1,017 drones" is a CLAIM, labelled as such.
//
// Local check (run twice into two fresh dirs; both outputs must be
// byte-identical to the bundled entry.png):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   sha256sum out/entry.png entry.png   # the two hashes must match

import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_SIG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const SIZE_CAP = 1024 * 1024;
const WANT_W = 1024;
const WANT_H = 1024;
const FILE_NAME = "entry.png";
// sha256 of the verified entry.png (1024x1024, 159,455 bytes).
// Pinned so the program refuses a bundled picture that was edited
// after verification instead of silently shipping different bytes.
const EXPECTED_SHA256 =
  "68f1d0a461eae6dec18b80cab792725bfd68af73ecfe0775dbf7fcdcce9a3ce7";

function sha256hex(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function loadPicture(path) {
  const info = statSync(path, { throwIfNoEntry: false });
  if (info === undefined) {
    throw new Error(`bundled ${FILE_NAME} is missing: ${path}`);
  }
  if (info.size > SIZE_CAP) {
    throw new Error(`${FILE_NAME} is ${info.size} bytes, over 1 MiB`);
  }
  const bytes = readFileSync(path);
  if (sha256hex(bytes) !== EXPECTED_SHA256) {
    throw new Error(
      `${FILE_NAME} sha256=${sha256hex(bytes)}, want ${EXPECTED_SHA256} ` +
        `(bundled picture changed after verification)`,
    );
  }
  if (!bytes.subarray(0, PNG_SIG.length).equals(PNG_SIG)) {
    throw new Error(`${FILE_NAME} is not a PNG`);
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== WANT_W || height !== WANT_H) {
    throw new Error(`${FILE_NAME} is ${width}x${height}, want 1024x1024`);
  }
  return bytes;
}

function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const here = dirname(fileURLToPath(import.meta.url));
  const source = join(here, FILE_NAME);
  const target = join(outDir, FILE_NAME);
  const picture = loadPicture(source);
  mkdirSync(outDir, { recursive: true });
  copyFileSync(source, target);
  const delivered = readFileSync(target);
  if (!delivered.equals(picture)) {
    throw new Error("output entry.png differs from the bundled entry.png");
  }
  console.log(
    `wrote ${target} (${delivered.length} bytes, ` +
      `sha256=${sha256hex(delivered)}, verified identical)`,
  );
}

main();
