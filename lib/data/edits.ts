import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { avatarPublicUrl } from "@/lib/supabase/env";
import { demoEditDetail, demoEdits } from "./demo";
import { FORMAT_RATIO, formatFacets, mmss, type EditCard, type EditDetail, type EditFormat, type EditMarker, type EditMedia } from "./types";

// Reading edits for the feed, the edit page and the galaxy. RLS decides visibility:
// everyone sees published edits; creators also see their own processing ones.

const CARD_COLUMNS = `
  id, public_id, title, format, aspect_ratio, duration_ms, source, playback_id, external_id,
  thumbnail_url, dominant_colours, demo_poster, status, published_at, created_at, creator_id,
  marker_count, technique_count,
  creator:profiles!edits_creator_id_fkey(handle, display_name, avatar_url, avatar_path),
  edit_techniques(technique:techniques(label, browse_label, parent:techniques!techniques_parent_id_fkey(browse_label))),
  edit_categories(category:categories(label)),
  edit_creative_sequences(sequence:creative_sequences(label))
`;

/** How many edits the feed and galaxy load at once (search is client-side for now). */
export const FEED_LIMIT = 200;

type Row = Record<string, unknown> & {
  id: string;
  public_id: string;
  title: string;
  format: EditFormat;
  status: string;
  creator: { handle: string; display_name: string; avatar_url: string | null; avatar_path: string | null } | null;
  edit_techniques?: { technique: { label: string; browse_label: string | null; parent: { browse_label: string | null } | null } | null }[];
  edit_categories?: { category: { label: string } | null }[];
  edit_creative_sequences?: { sequence: { label: string } | null }[];
};

const str = (v: unknown) => (typeof v === "string" && v ? v : null);

export function toCard(row: Row, viewerId: string | null): EditCard {
  const techniques = (row.edit_techniques ?? []).map((x) => x.technique).filter((t): t is NonNullable<typeof t> => !!t);
  const tq = [...new Set(techniques.flatMap((t) => [t.browse_label, t.parent?.browse_label]).filter((v): v is string => !!v))];
  const durMs = typeof row.duration_ms === "number" ? row.duration_ms : null;
  const thumb = str(row.thumbnail_url);
  const demo = row.demo_poster && typeof row.demo_poster === "object" ? (row.demo_poster as Record<string, unknown>) : null;
  const playbackId = str(row.playback_id);
  const externalId = str(row.external_id);
  const status = row.status === "published" || row.status === "processing" ? row.status : "failed";
  let media: EditMedia = { kind: "none" };
  if (status !== "failed") {
    if (row.source === "youtube" && externalId) media = { kind: "youtube", id: externalId };
    else if (row.source === "vimeo" && externalId) media = { kind: "vimeo", id: externalId };
    else if (playbackId) media = { kind: "hls", playbackId };
    else if (demo) media = { kind: "demo" };
  }
  const creator = row.creator;
  const colours = Array.isArray(row.dominant_colours) ? (row.dominant_colours as string[]) : [];
  return {
    id: row.id,
    publicId: row.public_id,
    t: row.title,
    by: "@" + (creator?.handle ?? "unknown"),
    byName: creator?.display_name ?? "Unknown",
    byAvatar: creator ? (creator.avatar_path ? avatarPublicUrl(creator.avatar_path) : creator.avatar_url) : null,
    creatorId: String(row.creator_id),
    tech: techniques.map((t) => t.label),
    tags: {
      cat: (row.edit_categories ?? []).map((x) => x.category?.label).filter((v): v is string => !!v),
      fmt: formatFacets(row.format),
      tq,
      seq: (row.edit_creative_sequences ?? []).map((x) => x.sequence?.label).filter((v): v is string => !!v),
    },
    dur: mmss(durMs),
    durMs,
    r: str(row.aspect_ratio) ?? FORMAT_RATIO[row.format],
    fmt: row.format,
    // The thumbnail fills the poster frame; a dark fill shows while it loads.
    bg: thumb ? `url("${thumb.replace(/"/g, "%22")}") center / cover no-repeat, #141416` : String(demo?.bg ?? (colours.length ? `linear-gradient(140deg,${colours[0]},#0E0E10)` : "#141416")),
    colours,
    status,
    publishedAt: str(row.published_at),
    media,
    thumb,
    mine: !!viewerId && row.creator_id === viewerId,
    markerCount: Number(row.marker_count ?? 0),
    techniqueCount: Number(row.technique_count ?? 0),
    ...(demo && !thumb ? (demo as Partial<EditCard>) : {}),
  };
}

async function viewer() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: typeof data?.claims?.sub === "string" ? data.claims.sub : null };
}

/** Published edits, newest first, with the viewer's own unpublished ones on top. */
export const listEdits = cache(async (): Promise<EditCard[]> => {
  const v = await viewer();
  if (!v) return demoEdits();
  const { data, error } = await v.supabase
    .from("edits")
    .select(CARD_COLUMNS)
    .in("status", ["published", "processing", "failed"])
    .order("published_at", { ascending: false, nullsFirst: true })
    .limit(FEED_LIMIT);
  if (error || !data) return [];
  return (data as unknown as Row[]).map((r) => toCard(r, v.userId)).filter((c) => c.status === "published" || c.mine);
});

/** One edit with its markers and the technique copy behind the Breakdown panel. */
export const getEditDetail = cache(async (publicId: string): Promise<EditDetail | null> => {
  const v = await viewer();
  if (!v) return demoEditDetail(publicId);
  const { data, error } = await v.supabase
    .from("edits")
    .select(`${CARD_COLUMNS}, description, original_link, credit_name,
      markers(t_ms, name, note, technique:techniques(label, default_note, why_it_works, how_to_use))`)
    .eq("public_id", publicId)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as unknown as Row & {
    description: string | null;
    original_link: string | null;
    credit_name: string | null;
    markers: { t_ms: number; name: string; note: string | null; technique: { label: string; default_note: string | null; why_it_works: string | null; how_to_use: string | null } | null }[];
  };
  const markers: EditMarker[] = [...(row.markers ?? [])]
    .sort((a, b) => a.t_ms - b.t_ms)
    .map((m) => ({
      tMs: m.t_ms,
      name: m.name,
      note: m.note,
      technique: m.technique ? { label: m.technique.label, note: m.technique.default_note, why: m.technique.why_it_works, use: m.technique.how_to_use } : null,
    }));
  return { ...toCard(row, v.userId), description: row.description, originalLink: row.original_link, credit: row.credit_name, markers };
});
