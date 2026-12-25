import "server-only";
import jpeg from "jpeg-js";
import { PNG } from "pngjs";
import { dominantColours } from "./dominant";

const MAX_BYTES = 3 * 1024 * 1024;

/** Downloads a (small) thumbnail and returns its dominant colours; [] if anything fails. */
export async function coloursFromImageUrl(url: string, fetchImpl: typeof fetch = fetch): Promise<string[]> {
  try {
    const res = await fetchImpl(url, { headers: { accept: "image/jpeg,image/png" }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) return [];
    const isPng = buf[0] === 0x89 && buf[1] === 0x50;
    const img = isPng ? PNG.sync.read(buf) : jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 64 });
    return dominantColours({ data: img.data, width: img.width, height: img.height });
  } catch {
    return [];
  }
}
