// Opaque page cursors: the last row's score and id, plus the clock the first page was
// ranked with, so later pages continue the same snapshot (see search_edits()).

export type Cursor = { s: number; i: string; n: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function encodeCursor(c: Cursor): string {
  return Buffer.from(JSON.stringify([c.s, c.i, c.n])).toString("base64url");
}

/** Null for anything that isn't a cursor we made (tampered or stale input starts over). */
export function decodeCursor(raw: string | null | undefined): Cursor | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (!Array.isArray(v) || v.length !== 3) return null;
    const [s, i, n] = v;
    if (typeof s !== "number" || !Number.isFinite(s) || typeof i !== "string" || typeof n !== "string") return null;
    if (!UUID_RE.test(i) && !/^[\w-]{1,40}$/.test(i)) return null;
    if (Number.isNaN(Date.parse(n))) return null;
    return { s, i, n };
  } catch {
    return null;
  }
}
