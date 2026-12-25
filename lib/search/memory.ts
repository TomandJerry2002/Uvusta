import type { EditCard } from "@/lib/data/types";
import { colourDistance } from "./colour";
import {
  FACET_GROUPS,
  PAGE_SIZE,
  creatorOf,
  posterOf,
  searchInputSchema,
  type BrowseData,
  type FacetKey,
  type SearchInput,
  type SearchPage,
  type Suggestion,
} from "./types";

// searchEdits() over a list of edits in memory: demo mode (no backend) and tests.
// Same inputs and outputs as the Postgres backend, simpler matching: substring text,
// newest first, Lab colour distance. Synchronous, so demo screens never flash.

/** The prototype's browse values (the database has the same ones, see browse_facets()). */
export const DEMO_FACETS: Record<FacetKey, string[]> = {
  cat: ["Cinematic", "Short-form Content", "Music Videos", "Commercials & Ads", "Motion Design", "Documentaries"],
  fmt: ["Reels", "TikTok", "YouTube Shorts", "YouTube Videos", "Vertical Videos", "Horizontal Videos"],
  tq: ["Speed Ramping", "Match Cuts", "Masking", "Motion Tracking", "Transitions", "Motion Blur"],
  seq: ["Intro & Hooks", "Scene Transitions", "Beat Synchronization", "Build-ups & Drops", "Montage Sequences", "Before & After"],
};

const time = (e: EditCard) => Date.parse(e.publishedAt ?? "") || 0;
const haystack = (e: EditCard) => (e.t + " " + e.by + " " + e.byName + " " + e.tech.join(" ") + " " + Object.values(e.tags).flat().join(" ")).toLowerCase();

export class MemorySearch {
  constructor(private readonly edits: EditCard[]) {}

  /** Published edits, newest first. */
  private published() {
    return this.edits.filter((e) => e.status === "published").sort((a, b) => time(b) - time(a));
  }

  search(input: SearchInput = {}): SearchPage {
    const p = searchInputSchema.parse(input);
    const limit = p.limit ?? PAGE_SIZE;
    const offset = Math.max(0, parseInt((p.cursor ?? "").replace(/^o:/, ""), 10) || 0);
    let rows = this.published();
    if (p.facet) rows = rows.filter((e) => (e.tags[p.facet!.k] ?? []).includes(p.facet!.v));
    if (p.colours?.length) {
      rows = rows
        .map((e) => ({ e, d: colourDistance(p.colours!, e.colours) }))
        .filter((x): x is { e: EditCard; d: number } => x.d !== null)
        .sort((a, b) => a.d - b.d)
        .map((x) => x.e);
    } else if (p.q) {
      const who = creatorOf(p.q);
      const q = p.q.toLowerCase();
      rows = rows.filter((e) => (who ? e.by.toLowerCase() === "@" + who : haystack(e).includes(q)));
    }
    const page = rows.slice(offset, offset + limit);
    const plain = !p.q && !p.facet && !p.colours?.length;
    const pinned = plain && offset === 0 ? this.edits.filter((e) => e.mine && e.status !== "published") : [];
    return { edits: page, next: offset + limit < rows.length ? "o:" + (offset + limit) : null, pinned };
  }

  suggest(raw: string, limit = 6): Suggestion[] {
    const q = raw.trim().toLowerCase();
    if (q.length < 2) return [];
    const out: (Suggestion & { s: number })[] = [];
    const score = (label: string) => {
      const l = label.toLowerCase();
      return l.startsWith(q) ? 1 : l.includes(q) ? 0.7 : 0;
    };
    const add = (s: Omit<Suggestion, "edit" | "facet"> & Partial<Suggestion>) => {
      const sc = score(s.label) * (s.kind === "edit" ? 0.95 : 1);
      if (sc && !out.some((o) => o.kind === s.kind && o.label === s.label)) out.push({ facet: null, edit: null, ...s, s: sc });
    };
    for (const v of DEMO_FACETS.tq) add({ kind: "technique", label: v, value: v, facet: { k: "tq", v } });
    for (const v of DEMO_FACETS.cat) add({ kind: "category", label: v, value: v, facet: { k: "cat", v } });
    const pub = this.published();
    for (const e of pub) for (const t of e.tech) add({ kind: "technique", label: t, value: t });
    for (const e of pub) add({ kind: "creator", label: e.by, value: e.by });
    for (const e of pub) add({ kind: "edit", label: e.t, value: e.publicId, edit: e });
    return out
      .sort((a, b) => b.s - a.s)
      .slice(0, limit)
      .map((x) => ({ kind: x.kind, label: x.label, value: x.value, facet: x.facet, edit: x.edit }));
  }

  browse(per = 2): BrowseData {
    const pub = this.published();
    const groups = FACET_GROUPS.map((g) => ({
      ...g,
      values: DEMO_FACETS[g.k].map((label) => {
        const hits = pub.filter((e) => (e.tags[g.k] ?? []).includes(label));
        return { label, n: hits.length, thumbs: hits.slice(0, per).map(posterOf) };
      }),
    }));
    const editors: BrowseData["editors"] = [];
    for (const e of pub) if (editors.length < 7 && !editors.some((x) => x.by === e.by)) editors.push({ by: e.by, bg: e.bg, tc: e.tc });
    return { groups, editors };
  }
}
