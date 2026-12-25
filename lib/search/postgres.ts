import "server-only";
import type { SupabaseServerClient } from "@/lib/supabase/server";
import { CARD_COLUMNS, toCard, type Row } from "@/lib/data/edits";
import type { EditCard } from "@/lib/data/types";
import { decodeCursor, encodeCursor } from "./cursor";
import {
  FACET_GROUPS,
  PAGE_SIZE,
  creatorOf,
  posterOf,
  type BrowseData,
  type FacetKey,
  type SearchPage,
  type SearchQuery,
  type Suggestion,
} from "./types";

// searchEdits() on Postgres. The database decides what matches and in what order
// (public.search_edits, browse_facets, search_suggestions in the feed-search
// migration); this file only passes arguments and turns ids into cards.

const FACET_ARG: Record<FacetKey, string> = { cat: "p_category", fmt: "p_format", tq: "p_technique", seq: "p_sequence" };

type Ctx = { supabase: SupabaseServerClient; userId: string | null };

/** Cards for these ids, in the given order (RLS still applies). */
async function cards({ supabase, userId }: Ctx, ids: string[]): Promise<Map<string, EditCard>> {
  if (!ids.length) return new Map();
  const { data, error } = await supabase.from("edits").select(CARD_COLUMNS).in("id", ids);
  if (error) throw new Error("cards: " + error.message);
  return new Map((data as unknown as Row[]).map((r) => [r.id, toCard(r, userId)]));
}
const ordered = (ids: string[], m: Map<string, EditCard>) => ids.map((id) => m.get(id)).filter((c): c is EditCard => !!c);

export async function pgSearch(ctx: Ctx, p: SearchQuery): Promise<SearchPage> {
  const limit = p.limit ?? PAGE_SIZE;
  const cur = decodeCursor(p.cursor);
  const who = creatorOf(p.q);
  const args: Record<string, unknown> = {
    p_q: who ? null : p.q || null,
    p_creator: who,
    p_colours: p.colours?.length ? p.colours : null,
    p_after_score: cur?.s ?? null,
    p_after_id: cur?.i ?? null,
    p_now: cur?.n ?? new Date().toISOString(),
    p_limit: limit + 1, // one extra tells us whether there's another page
  };
  if (p.facet) args[FACET_ARG[p.facet.k]] = p.facet.v;

  const plainFirstPage = !cur && !p.q && !p.facet && !p.colours?.length && !!ctx.userId;
  const [ranked, mine] = await Promise.all([
    ctx.supabase.rpc("search_edits", args),
    // The viewer's own edits that aren't live yet sit above the first feed page.
    plainFirstPage
      ? ctx.supabase.from("edits").select(CARD_COLUMNS).eq("creator_id", ctx.userId!).in("status", ["processing", "failed"]).order("created_at", { ascending: false }).limit(8)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (ranked.error) throw new Error("search_edits: " + ranked.error.message);
  const rows = (ranked.data ?? []) as { id: string; score: number }[];
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  const m = await cards(ctx, page.map((r) => r.id));
  return {
    edits: ordered(page.map((r) => r.id), m),
    next: rows.length > limit && last ? encodeCursor({ s: last.score, i: last.id, n: String(args.p_now) }) : null,
    pinned: ((mine.data ?? []) as unknown as Row[]).map((r) => toCard(r, ctx.userId)),
  };
}

export async function pgSuggest(ctx: Ctx, q: string, limit = 6): Promise<Suggestion[]> {
  const { data, error } = await ctx.supabase.rpc("search_suggestions", { p_q: q, p_limit: limit });
  if (error) throw new Error("search_suggestions: " + error.message);
  const rows = (data ?? []) as { kind: Suggestion["kind"]; label: string; value: string; facet: "tq" | "cat" | null; edit_id: string | null }[];
  const m = await cards(ctx, rows.map((r) => r.edit_id).filter((x): x is string => !!x));
  return rows.map((r) => {
    const edit = r.edit_id ? (m.get(r.edit_id) ?? null) : null;
    return {
      kind: r.kind,
      label: r.label,
      value: edit ? edit.publicId : r.value,
      // Facet techniques and categories open their browse facet; others search by name.
      facet: r.facet ? { k: r.facet, v: r.label } : null,
      edit,
    };
  }).filter((s) => s.kind !== "edit" || s.edit);
}

export async function pgBrowse(ctx: Ctx, per = 2): Promise<BrowseData> {
  const [facets, trending] = await Promise.all([
    ctx.supabase.rpc("browse_facets", { p_per: per }),
    ctx.supabase.rpc("trending_editors", { p_limit: 7 }),
  ]);
  if (facets.error) throw new Error("browse_facets: " + facets.error.message);
  if (trending.error) throw new Error("trending_editors: " + trending.error.message);
  const fr = (facets.data ?? []) as { kind: FacetKey; label: string; sort: number; n: number; edit_ids: string[] }[];
  const tr = (trending.data ?? []) as { handle: string; edit_id: string }[];
  const m = await cards(ctx, [...new Set([...fr.flatMap((r) => r.edit_ids), ...tr.map((t) => t.edit_id)])]);
  return {
    groups: FACET_GROUPS.map((g) => ({
      ...g,
      values: fr
        .filter((r) => r.kind === g.k)
        .sort((a, b) => a.sort - b.sort)
        .map((r) => ({ label: r.label, n: r.n, thumbs: ordered(r.edit_ids, m).map(posterOf) })),
    })),
    editors: tr.map((t) => {
      const e = m.get(t.edit_id);
      return { by: "@" + t.handle, bg: e?.bg ?? "var(--u-sf3)", tc: e?.tc };
    }),
  };
}
