import { ED, TAGS, NOTES, WHY, type DemoEdit } from "./demo-source";
import type { EditCard, EditDetail, EditFormat } from "./types";

// The prototype's 16 sample edits as EditCards. Only used when Supabase isn't
// configured, so the app still runs (and matches the prototype) with no backend.

const fmtOf = (r: string): EditFormat => (r === "16 / 9" ? "landscape" : r === "1 / 1" ? "square" : "portrait");
const secs = (dur: string) => {
  const [m, s] = dur.split(":").map(Number);
  return m * 60 + s;
};
const DAY = 86_400_000;

function card(e: DemoEdit, i: number, now: number): EditCard {
  const { t, by, tech, dur, r, bg, txt, tf, ts, tw, ti, tl, tc, streak, ring, ui, grid } = e;
  return {
    id: "demo-" + i,
    publicId: "demo" + String(i).padStart(2, "0"),
    t,
    by,
    byName: by.replace(/^@/, "").split(/[._]/).map((w) => (w ? w[0].toUpperCase() + w.slice(1) : "")).join(" "),
    byAvatar: null,
    creatorId: "demo-" + by,
    tech,
    tags: TAGS[i],
    dur,
    durMs: secs(dur) * 1000,
    r,
    fmt: fmtOf(r),
    bg,
    colours: (bg.match(/#[0-9A-Fa-f]{6}/g) ?? []).slice(0, 5),
    status: "published",
    publishedAt: new Date(now - i * 1.5 * DAY).toISOString(),
    media: { kind: "demo" },
    thumb: null,
    mine: false,
    markerCount: 3,
    techniqueCount: 3,
    ...{ txt, tf, ts, tw, ti, tl, tc, streak, ring, ui, grid },
  };
}

export function demoEdits(now = Date.now()): EditCard[] {
  return ED.map((e, i) => card(e, i, now));
}

/** Demo detail: three markers at 18 / 47 / 74 %, as the prototype placed them. */
export function demoEditDetail(publicId: string, now = Date.now()): EditDetail | null {
  const i = demoEdits(now).findIndex((c) => c.publicId === publicId);
  if (i < 0) return null;
  const c = card(ED[i], i, now);
  const at = [0.18, 0.47, 0.74];
  const markers = [...c.tech, "Sound design"].slice(0, 3).map((label, k) => ({
    tMs: Math.round((c.durMs ?? 0) * at[k]),
    name: label,
    note: null,
    technique: { label, note: NOTES[label] ?? null, why: (WHY[label] ?? WHY._)[1], use: (WHY[label] ?? WHY._)[2] },
  }));
  return { ...c, description: null, originalLink: null, credit: null, markers };
}
