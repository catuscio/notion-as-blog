import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { brand } from "../src/config/brand.ts";

// Runs before every production build, even when no content routes are prerendered.
const path = join(process.cwd(), "public", brand.fonts.og.path);
const bytes = await readFile(path);
if (bytes.length < 1024 || (bytes.toString("ascii", 0, 4) !== "OTTO" && bytes.readUInt32BE(0) !== 0x00010000)) {
  throw new Error("OG font must be a valid local OpenType or TrueType file");
}
console.log(`Bundled OG font verified (${bytes.length} bytes)`);
