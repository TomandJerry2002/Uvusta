import { normaliseHex } from "./colour";
import { FACET_KEYS, type FacetKey } from "./types";

// The feed's query in the address bar: /?q=speed+ramp, /?tq=Speed+Ramping,
// /?color=1A2B3C,FFEEDD. One facet or colour list at a time, as the UI allows.

export type FeedQuery = { q: string; facet: { k: FacetKey; v: string } | null; colours: string[] };

export const EMPTY_QUERY: FeedQuery = { q: "", facet: null, colours: [] };

type Params = URLSearchParams | Record<string, string | string[] | undefined>;
const get = (p: Params, k: string) => {
  const v = p instanceof URLSearchParams ? p.get(k) : p[k];
  return (Array.isArray(v) ? v[0] : v) ?? "";
};

export function parseFeedQuery(p: Params): FeedQuery {
  const colours = get(p, "color")
    .split(",")
    .map((h) => normaliseHex(h.trim()))
    .filter((h): h is string => !!h)
    .slice(0, 4);
  if (colours.length) return { q: "", facet: null, colours };
  for (const k of FACET_KEYS) {
    const v = get(p, k).trim().slice(0, 60);
    if (v) return { q: "", facet: { k, v }, colours: [] };
  }
  return { q: get(p, "q").trim().slice(0, 120), facet: null, colours: [] };
}

export function feedQueryString(f: FeedQuery): string {
  const p = new URLSearchParams();
  if (f.colours.length) p.set("color", f.colours.map((h) => h.replace("#", "")).join(","));
  else if (f.facet) p.set(f.facet.k, f.facet.v);
  else if (f.q) p.set("q", f.q);
  const s = p.toString();
  return s ? "?" + s : "";
}

export function sameFeedQuery(a: FeedQuery, b: FeedQuery): boolean {
  return feedQueryString(a) === feedQueryString(b);
}
