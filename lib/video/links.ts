// "Import from link": YouTube and Vimeo, read through their public oEmbed endpoints.
// Nothing is downloaded; imported edits play in the provider's embedded player.

export type ParsedLink = { source: "youtube" | "vimeo"; externalId: string; url: string; vertical: boolean };

/** Recognises YouTube and Vimeo video links. Null for anything else. */
export function parseVideoLink(raw: string): ParsedLink | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^(www\.|m\.)/, "");
  const ytId = /^[A-Za-z0-9_-]{11}$/;
  if (host === "youtu.be") {
    const id = u.pathname.slice(1).split("/")[0];
    return ytId.test(id) ? { source: "youtube", externalId: id, url: `https://www.youtube.com/watch?v=${id}`, vertical: false } : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    const parts = u.pathname.split("/").filter(Boolean);
    let id = u.searchParams.get("v") ?? "";
    let vertical = false;
    if (!id && ["shorts", "embed", "live", "v"].includes(parts[0])) {
      id = parts[1] ?? "";
      vertical = parts[0] === "shorts";
    }
    if (!ytId.test(id)) return null;
    return { source: "youtube", externalId: id, url: vertical ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`, vertical };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const parts = u.pathname.split("/").filter(Boolean);
    const i = parts.findIndex((p) => /^\d{5,12}$/.test(p));
    if (i < 0) return null;
    const id = parts[i];
    // Unlisted videos carry a hash: vimeo.com/123456/abcdef or ?h=abcdef
    const hash = (parts[i + 1] && /^[0-9a-f]{6,20}$/.test(parts[i + 1]) ? parts[i + 1] : u.searchParams.get("h")) ?? "";
    return { source: "vimeo", externalId: hash ? `${id}/${hash}` : id, url: hash ? `https://vimeo.com/${id}/${hash}` : `https://vimeo.com/${id}`, vertical: false };
  }
  return null;
}

export type OEmbedInfo = {
  title: string;
  authorName: string | null;
  authorUrl: string | null;
  thumbnailUrl: string | null;
  width: number | null;
  height: number | null;
  durationMs: number | null;
};

export function oembedEndpoint(link: ParsedLink): string {
  return link.source === "youtube"
    ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(link.url)}`
    : `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(link.url)}`;
}

/** Reads the provider's oEmbed record. Throws on private, removed or unknown videos. */
export async function fetchOEmbed(link: ParsedLink, fetchImpl: typeof fetch = fetch): Promise<OEmbedInfo> {
  const res = await fetchImpl(oembedEndpoint(link), { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(res.status === 404 || res.status === 401 || res.status === 403 ? "unavailable" : "oembed_failed");
  const j = (await res.json()) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && v > 0 ? v : null);
  const str = (v: unknown) => (typeof v === "string" && v ? v : null);
  // YouTube's "hqdefault" thumbnail is letterboxed; the maxres one isn't always there.
  return {
    title: (str(j.title) ?? "Untitled").slice(0, 80),
    authorName: str(j.author_name)?.slice(0, 80) ?? null,
    authorUrl: str(j.author_url),
    thumbnailUrl: str(j.thumbnail_url),
    width: num(j.width),
    height: num(j.height),
    durationMs: num(j.duration) ? Math.round((j.duration as number) * 1000) : null,
  };
}
