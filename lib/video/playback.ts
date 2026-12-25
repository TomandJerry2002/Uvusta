// Public playback URLs, safe to build in the browser (no secrets). These follow Mux's
// URL scheme; when another provider is added, its URL builders go here too and the
// edit's `provider` picks between them.

export function hlsUrl(playbackId: string): string {
  return `https://stream.mux.com/${encodeURIComponent(playbackId)}.m3u8`;
}

export function thumbnailUrl(playbackId: string, opts: { width?: number; timeSec?: number; format?: "jpg" | "webp" | "png" } = {}): string {
  const u = new URL(`https://image.mux.com/${encodeURIComponent(playbackId)}/thumbnail.${opts.format ?? "jpg"}`);
  if (opts.width) u.searchParams.set("width", String(opts.width));
  if (opts.timeSec != null) u.searchParams.set("time", String(opts.timeSec));
  return u.toString();
}

/** Embeds for imported links. */
export function youtubeEmbedUrl(id: string, origin: string): string {
  const u = new URL(`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`);
  for (const [k, v] of Object.entries({ enablejsapi: "1", playsinline: "1", rel: "0", controls: "0", modestbranding: "1", origin })) u.searchParams.set(k, v);
  return u.toString();
}

export function vimeoEmbedUrl(externalId: string): string {
  const [id, hash] = externalId.split("/");
  const u = new URL(`https://player.vimeo.com/video/${encodeURIComponent(id)}`);
  if (hash) u.searchParams.set("h", hash);
  for (const [k, v] of Object.entries({ controls: "0", playsinline: "1", dnt: "1", title: "0", byline: "0", portrait: "0" })) u.searchParams.set(k, v);
  return u.toString();
}
