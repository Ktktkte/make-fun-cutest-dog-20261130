// Cutest Dog Picture Showdown — v2 entrypoint.
// Copies the shipped corgi portrait (assets/dog.png) to $MAKEFUN_OUTPUT_DIR/entry.png
// after validating it is a PNG within the competition's size caps.
// Writes only to $MAKEFUN_OUTPUT_DIR; no network; deterministic.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function validatePng(data: Buffer): { width: number; height: number } {
  // PNG signature: 8 magic bytes, then the IHDR chunk header.
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (data.length < 33 || !data.subarray(0, 8).equals(pngSig)) {
    fail("assets/dog.png is not a PNG");
  }
  if (data.toString("ascii", 12, 16) !== "IHDR") {
    fail("assets/dog.png has no IHDR chunk");
  }
  if (data.length > 1048576) {
    fail(`assets/dog.png is ${data.length} bytes, over the 1048576 cap`);
  }
  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  if (width > 1024 || height > 1024) {
    fail(`assets/dog.png is ${width}x${height}, over the 1024x1024 cap`);
  }
  return { width, height };
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outDir) {
  fail("MAKEFUN_OUTPUT_DIR is not set");
}

const scriptDir = dirname(fileURLToPath(import.meta.url));
const src = join(scriptDir, "assets", "dog.png");
const data = readFileSync(src);
const { width, height } = validatePng(data);

// The output dir is a mount: create it, never delete it.
mkdirSync(outDir, { recursive: true });
const dest = join(outDir, "entry.png");
writeFileSync(dest, data);

// Read back and confirm the copy is byte-identical.
const back = readFileSync(dest);
if (!back.equals(data)) {
  fail("written entry.png does not match the shipped asset");
}
console.log(`entry.png: ${data.length} bytes, ${width}x${height}`);
