// Dominant colours of an image, for colour search. Pure and deterministic: pixels are
// bucketed (4 bits per channel), the biggest buckets win, and near-duplicates merge.

export type Rgba = { data: Uint8Array | Uint8ClampedArray | Buffer; width: number; height: number };

const hex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();

export function dominantColours(img: Rgba, k = 5): string[] {
  const { data, width, height } = img;
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  // Sample at most ~4096 pixels.
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 4096)));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 128) continue; // transparent
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const s = buckets.get(key);
      if (s) { s.n++; s.r += r; s.g += g; s.b += b; } else buckets.set(key, { n: 1, r, g, b });
    }
  }
  const ranked = [...buckets.values()]
    .map((s) => ({ n: s.n, r: s.r / s.n, g: s.g / s.n, b: s.b / s.n }))
    .sort((a, b) => b.n - a.n);
  const picked: typeof ranked = [];
  for (const c of ranked) {
    const near = picked.find((p) => Math.hypot(p.r - c.r, p.g - c.g, p.b - c.b) < 48);
    if (near) {
      const n = near.n + c.n;
      near.r = (near.r * near.n + c.r * c.n) / n; near.g = (near.g * near.n + c.g * c.n) / n; near.b = (near.b * near.n + c.b * c.n) / n;
      near.n = n;
    } else if (picked.length < k) picked.push({ ...c });
  }
  return picked.sort((a, b) => b.n - a.n).map((c) => hex(c.r, c.g, c.b));
}
