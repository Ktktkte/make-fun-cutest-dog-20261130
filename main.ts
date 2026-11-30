// Cutest Dog Picture Showdown — entrypoint.
// Copies the shipped AI-generated dog portrait to $MAKEFUN_OUTPUT_DIR/entry.png,
// validating it first against the competition's sealed-scorer limits
// (whole PNG, at most 1,048,576 bytes, at most 1024x1024 px).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const MAX_DIMENSION = 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(message: string): never {
  throw new Error(`dog entry: ${message}`);
}

function parsePngDimensions(png: Buffer): { width: number; height: number } {
  if (png.length < 24 || !png.subarray(0, 8).equals(PNG_SIGNATURE)) {
    fail("shipped asset is not a PNG (bad 8-byte signature)");
  }
  if (png.toString("ascii", 12, 16) !== "IHDR") {
    fail("shipped asset is not a PNG (missing IHDR chunk)");
  }
  return {
    width: png.readUInt32BE(16),
    height: png.readUInt32BE(20),
  };
}

const scriptDir = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(scriptDir, "assets", "dog.png");

const outputDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outputDir) {
  fail("MAKEFUN_OUTPUT_DIR is not set");
}

const png = readFileSync(sourcePath);
if (png.length > MAX_BYTES) {
  fail(`shipped PNG is ${png.length} bytes, over the ${MAX_BYTES} byte limit`);
}
const { width, height } = parsePngDimensions(png);
if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
  fail(`shipped PNG is ${width}x${height}, over the ${MAX_DIMENSION}x${MAX_DIMENSION} limit`);
}

mkdirSync(outputDir, { recursive: true });
const outPath = join(outputDir, "entry.png");
writeFileSync(outPath, png);

// Read the written file back and verify it matches the shipped asset byte-for-byte.
const written = readFileSync(outPath);
if (!written.equals(png)) {
  fail("written entry.png does not match the shipped asset byte-for-byte");
}
console.log(`entry.png: ${png.length} bytes, ${width}x${height}`);
