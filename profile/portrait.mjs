// Redraws the GitHub avatar as a 40x40 grid of brightness levels in portrait.json.
// Run it only when the avatar or "portraitCrop" in config.json changes.
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const GRID = 40;
const CELL = 8; // pixels sampled per grid square, in each direction
const SIZE = GRID * CELL;
const LEVELS = 7;
const FRINGE = 3; // pixels next to the backdrop to skip, because the photo blends them with white

const { username, portraitCrop: crop } = JSON.parse(await readFile(new URL("config.json", import.meta.url)));
const response = await fetch(`https://github.com/${username}.png?size=460`);
if (!response.ok) throw new Error(`Avatar download failed: HTTP ${response.status}`);

const { data } = await sharp(Buffer.from(await response.arrayBuffer()))
  .extract({ left: crop.left, top: crop.top, width: crop.size, height: crop.size })
  .resize(SIZE, SIZE)
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

// Flood-fill the plain backdrop from the top and sides. The bottom edge is left out so that light
// clothing touching it is not mistaken for backdrop.
const nearWhite = (i) => Math.min(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]) > 232;
const backdrop = new Uint8Array(SIZE * SIZE);
const queue = [];
for (let n = 0; n < SIZE; n++) queue.push(n, n * SIZE, n * SIZE + SIZE - 1);
while (queue.length) {
  const i = queue.pop();
  if (backdrop[i] || !nearWhite(i)) continue;
  backdrop[i] = 1;
  const x = i % SIZE;
  if (x > 0) queue.push(i - 1);
  if (x < SIZE - 1) queue.push(i + 1);
  if (i >= SIZE) queue.push(i - SIZE);
  if (i < SIZE * (SIZE - 1)) queue.push(i + SIZE);
}

const nearBackdrop = (x, y) => {
  for (let dy = -FRINGE; dy <= FRINGE; dy++) {
    for (let dx = -FRINGE; dx <= FRINGE; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE && backdrop[ny * SIZE + nx]) return true;
    }
  }
  return false;
};

// Mean brightness of the subject in each square, or null where the backdrop covers most of it.
const cells = Array.from({ length: GRID * GRID }, (_, cell) => {
  const left = (cell % GRID) * CELL;
  const top = Math.floor(cell / GRID) * CELL;
  let sum = 0;
  let count = 0;
  let covered = 0;
  for (let y = top; y < top + CELL; y++) {
    for (let x = left; x < left + CELL; x++) {
      const i = y * SIZE + x;
      if (backdrop[i]) continue;
      covered++;
      if (nearBackdrop(x, y)) continue;
      sum += 0.2126 * data[i * 3] + 0.7152 * data[i * 3 + 1] + 0.0722 * data[i * 3 + 2];
      count++;
    }
  }
  return covered > (CELL * CELL) / 2 && count ? sum / count : null;
});

// Stretch the contrast between the 2nd and 98th percentile so features survive only 7 levels.
const sorted = cells.filter((v) => v !== null).sort((a, b) => a - b);
const low = sorted[Math.floor(sorted.length * 0.02)];
const high = sorted[Math.floor(sorted.length * 0.98)];
const level = (v) => {
  if (v === null) return 0;
  const t = Math.min(1, Math.max(0, (v - low) / (high - low)));
  return 1 + Math.round(t * (LEVELS - 1));
};

const rows = Array.from({ length: GRID }, (_, y) =>
  cells.slice(y * GRID, (y + 1) * GRID).map(level).join(""));
await writeFile(new URL("portrait.json", import.meta.url), JSON.stringify(rows, null, 2) + "\n");
console.log(rows.map((r) => r.replace(/0/g, " ")).join("\n"));
