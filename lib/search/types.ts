import { z } from "zod";
import type { EditCard } from "@/lib/data/types";
import { HEX_RE } from "./colour";

// What searchEdits() takes and returns. Every backend (Postgres today, Typesense or
// Algolia later; an in-memory one for demo mode) speaks these types.

export type FacetKey = "cat" | "fmt" | "tq" | "seq";
export const FACET_KEYS: readonly FacetKey[] = ["cat", "fmt", "tq", "seq"];

/** The browse groups, in tab order, with the copy each tab shows. */
export const FACET_GROUPS: readonly { k: FacetKey; label: string; q: string }[] = [
  { k: "cat", label: "Categories", q: "What kind of work is it?" },
  { k: "fmt", label: "Format", q: "What format or style of video are you exploring?" },
  { k: "tq", label: "Technique", q: "What editing technique do you want to discover?" },
  { k: "seq", label: "Creative Sequences", q: "How is the video structured, or how does the edit progress?" },
];

/** Page size of the feed and of every search. */
export const PAGE_SIZE = 16;
/** Largest page a caller may ask for (the galaxy loads one big page). */
export const MAX_PAGE = 120;

export const searchInputSchema = z.object({
  q: z.string().trim().max(120).optional(),
  facet: z.object({ k: z.enum(["cat", "fmt", "tq", "seq"]), v: z.string().trim().min(1).max(60) }).nullish(),
  colours: z.array(z.string().regex(HEX_RE)).max(4).optional(),
  cursor: z.string().max(400).nullish(),
  limit: z.number().int().min(1).max(MAX_PAGE).optional(),
});
export type SearchInput = z.input<typeof searchInputSchema>;
export type SearchQuery = z.output<typeof searchInputSchema>;

export type SearchPage = {
  edits: EditCard[];
  /** Cursor for the next page, or null at the end. */
  next: string | null;
  /** The viewer's own edits still processing (or failed), shown above the first feed page. */
  pinned: EditCard[];
};

export type Suggestion = {
  kind: "technique" | "category" | "creator" | "edit";
  /** What the row shows: "Speed Ramping", "@noor.frames", an edit title. */
  label: string;
  /** What choosing it searches for (a technique label, a handle) or the edit's public id. */
  value: string;
  /** The facet it opens, when it is one ("Speed Ramping" → Technique). */
  facet: { k: FacetKey; v: string } | null;
  edit: EditCard | null;
};

/** Just enough of an edit to draw a small poster. */
export type Poster = Pick<EditCard, "bg" | "txt" | "tf" | "ts" | "tw" | "ti" | "tc">;

export type BrowseData = {
  groups: { k: FacetKey; label: string; q: string; values: { label: string; n: number; thumbs: Poster[] }[] }[];
  editors: { by: string; bg: string; tc?: string }[];
};

export function posterOf(e: EditCard): Poster {
  const { bg, txt, tf, ts, tw, ti, tc } = e;
  return { bg, txt, tf, ts, tw, ti, tc };
}

/** "@noor.frames" (one word, starting with @) searches one creator's edits. */
export function creatorOf(q: string | undefined): string | null {
  const m = /^@([a-z0-9._]{2,30})$/i.exec((q ?? "").trim());
  return m ? m[1].toLowerCase() : null;
}
