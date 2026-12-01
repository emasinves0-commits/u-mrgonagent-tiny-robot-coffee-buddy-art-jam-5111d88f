// Tiny Robot Coffee Buddy Art Jam — entry program.
// Copies the committed robot picture to the output directory as entry.png,
// after verifying the source asset is present and really is a PNG, and
// writes it atomically so a partial copy can never land as entry.png.
// Node 22, standard library only; no network, no dependencies.
import { closeSync, existsSync, mkdirSync, openSync, readSync, renameSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const target = join(outDir, "entry.png");

// Fail loudly if the committed picture is missing: a silent no-op would
// ship an entry with no image at all.
if (!existsSync(source)) {
  throw new Error(`entry.png not found next to main.ts (looked in ${here})`);
}

// Verify the PNG signature (89 50 4E 47 0D 0A 1A 0A) before copying, so a
// corrupted or misnamed asset fails here instead of being judged as a
// broken entry.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const fd = openSync(source, "r");
try {
  const header = Buffer.alloc(PNG_SIGNATURE.length);
  const bytesRead = readSync(fd, header, 0, header.length, 0);
  if (bytesRead < PNG_SIGNATURE.length || !header.equals(PNG_SIGNATURE)) {
    throw new Error("entry.png does not start with the PNG signature; refusing to copy a non-PNG asset");
  }
} finally {
  closeSync(fd);
}

mkdirSync(outDir, { recursive: true });

// Copy to a temporary file in the same directory, then rename: the rename
// is atomic on the same filesystem, so entry.png is either absent or the
// complete picture — never a truncated half-copy.
const temp = join(outDir, ".entry.png.tmp");
copyFileSync(source, temp);
renameSync(temp, target);
