"use server";

import { searchEdits, suggestSearches } from "./index";
import type { SearchInput, SearchPage, Suggestion } from "./types";

// What the browser calls: the next page of results, and suggestions while typing.

export async function fetchEdits(input: SearchInput): Promise<SearchPage> {
  return searchEdits(input);
}

export async function fetchSuggestions(q: string): Promise<Suggestion[]> {
  if (typeof q !== "string") return [];
  return suggestSearches(q);
}
