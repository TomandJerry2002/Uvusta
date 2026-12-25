// What the UI receives about edits. Field names follow the prototype's (t, by, tech,
// dur, r, bg…) so the ported screens render real edits without changes.

export type EditFormat = "landscape" | "portrait" | "square";
export type EditStatus = "processing" | "published" | "failed";

export type EditMedia =
  | { kind: "hls"; playbackId: string }
  | { kind: "youtube"; id: string }
  | { kind: "vimeo"; id: string }
  | { kind: "demo" } // prototype sample edit: poster only, simulated playback
  | { kind: "none" }; // not playable yet (processing) or failed

export type Facets = { cat: string[]; fmt: string[]; tq: string[]; seq: string[] };

export type EditCard = {
  id: string;
  publicId: string;
  /** Title. */
  t: string;
  /** Creator handle with @. */
  by: string;
  byName: string;
  byAvatar: string | null;
  creatorId: string;
  /** Technique names, for the tile caption and "Explore this technique further". */
  tech: string[];
  tags: Facets;
  /** Length as m:ss. */
  dur: string;
  durMs: number | null;
  /** CSS aspect ratio of the video, e.g. "16 / 9". */
  r: string;
  fmt: EditFormat;
  /** CSS background for the poster: the thumbnail, or a demo gradient. */
  bg: string;
  colours: string[];
  status: EditStatus;
  publishedAt: string | null;
  media: EditMedia;
  thumb: string | null;
  mine: boolean;
  markerCount: number;
  techniqueCount: number;
  // Demo posters only (the prototype's typographic posters).
  txt?: string;
  tf?: string;
  ts?: number;
  tw?: number;
  ti?: string;
  tl?: string;
  tc?: string;
  streak?: string;
  ring?: string;
  ui?: boolean;
  grid?: boolean;
};

export type EditMarker = {
  tMs: number;
  name: string;
  note: string | null;
  technique: { label: string; note: string | null; why: string | null; use: string | null } | null;
};

export type EditDetail = EditCard & {
  description: string | null;
  originalLink: string | null;
  credit: string | null;
  markers: EditMarker[];
};

export const mmss = (ms: number | null | undefined) => {
  if (!ms || ms < 0) return "0:00";
  const t = Math.round(ms / 1000);
  return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
};

/** Platform formats implied by the shape (the Format browse tab). */
export function formatFacets(fmt: EditFormat): string[] {
  if (fmt === "portrait") return ["Vertical Videos", "Reels", "TikTok", "YouTube Shorts"];
  if (fmt === "landscape") return ["Horizontal Videos", "YouTube Videos"];
  return [];
}

export const FORMAT_RATIO: Record<EditFormat, string> = { landscape: "16 / 9", portrait: "9 / 16", square: "1 / 1" };
