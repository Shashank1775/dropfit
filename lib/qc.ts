// Render quality check: sane size, and the garment's main colour actually shows up. Server-only (sharp).
import sharp from "sharp";

const SIDE = 64;
const rgb = (img: Buffer) => sharp(img).flatten({ background: "#fff" }).toColourspace("srgb").resize(SIDE, SIDE, { fit: "fill" }).raw().toBuffer();
const dist = (p: Buffer, i: number, c: number[]) => Math.hypot(p[i] - c[0], p[i + 1] - c[1], p[i + 2] - c[2]);

/** Dominant garment colour: the fullest 8x8x8 colour bin, ignoring pixels near the top-left (background) pixel. */
async function garmentColour(garment: Buffer) {
  const px = await rgb(garment);
  const bg = [px[0], px[1], px[2]];
  const bins = new Map<number, number[]>(); // bin -> [r, g, b, count]
  for (let i = 0; i < px.length; i += 3) {
    if (dist(px, i, bg) <= 40) continue;
    const bin = ((px[i] >> 5) << 6) | ((px[i + 1] >> 5) << 3) | (px[i + 2] >> 5);
    const sum = bins.get(bin) ?? [0, 0, 0, 0];
    bins.set(bin, [sum[0] + px[i], sum[1] + px[i + 1], sum[2] + px[i + 2], sum[3] + 1]);
  }
  const [r, g, b, n] = [...bins.values()].reduce((best, s) => (s[3] > best[3] ? s : best), [...bg, 1]); // all background: use it
  return [r / n, g / n, b / n];
}

/** Why the render fails the check, or undefined if it passes. */
export async function checkRender(result: Buffer, garment: Buffer): Promise<string | undefined> {
  const { width = 0, height = 0 } = await sharp(result).metadata();
  if (Math.min(width, height) < 256) return `Render is too small (${width}x${height}).`;
  const [colour, px] = await Promise.all([garmentColour(garment), rgb(result)]);
  let hits = 0;
  for (let i = 0; i < px.length; i += 3) if (dist(px, i, colour) <= 60) hits++;
  if (hits / (SIDE * SIDE) < 0.03) return "The garment's colour barely shows in the render.";
}
