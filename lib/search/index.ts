import "server-only";
import { cache } from "react";
import { viewer } from "@/lib/data/edits";
import { demoEdits } from "@/lib/data/demo";
import { MemorySearch } from "./memory";
import { pgBrowse, pgSearch, pgSuggest } from "./postgres";
import { searchInputSchema, type BrowseData, type SearchInput, type SearchPage, type Suggestion } from "./types";
import type { FeedQuery } from "./url";

// searchEdits(): the one door to finding edits (feed, facets, text, colour). Callers
// never see which engine answers. Today that's Postgres (lib/search/postgres.ts); to
// move to Typesense or Algolia, add a backend with the same three functions and pick
// it here. With no Supabase configured, the prototype's sample edits answer instead.

export async function searchEdits(input: SearchInput): Promise<SearchPage> {
  const p = searchInputSchema.parse(input);
  const v = await viewer();
  if (!v) return new MemorySearch(demoEdits()).search(p);
  return pgSearch(v, p);
}

export async function suggestSearches(q: string): Promise<Suggestion[]> {
  const text = q.trim().slice(0, 60);
  if (text.length < 2) return [];
  const v = await viewer();
  if (!v) return new MemorySearch(demoEdits()).suggest(text);
  return pgSuggest(v, text);
}

/** Facet values with counts and thumbnails, and trending editors. */
export const browseData = cache(async (): Promise<BrowseData> => {
  const v = await viewer();
  if (!v) return new MemorySearch(demoEdits()).browse();
  return pgBrowse(v);
});

/** The feed's first page for a URL query (server-rendered). */
export function feedPage(f: FeedQuery): Promise<SearchPage> {
  return searchEdits({ q: f.q || undefined, facet: f.facet, colours: f.colours.length ? f.colours : undefined });
}
