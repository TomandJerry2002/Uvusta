import { z } from "zod";
import { LIMITS } from "@/lib/limits";

// Marker rules for the Add an edit timeline and drafts. The database checks the same
// things again (markers_validate in the core-loop migration).

export const MARKER_NAME_MAX = 60;
/** Two markers closer than this are the same marker (the newer one wins). */
export const MARKER_MERGE_MS = 100;

export const markerSchema = z.object({
  t_ms: z.number().int().min(0).max(LIMITS.maxDurationMs),
  name: z.string().trim().min(1).max(MARKER_NAME_MAX),
});
export type DraftMarker = z.infer<typeof markerSchema>;

export type MarkerProblem = "empty_name" | "name_too_long" | "out_of_range" | "too_many";

/** Why a marker can't be added, or null. `durationMs` is the video length when known. */
export function markerProblem(m: { t_ms: number; name: string }, durationMs: number | null, count: number): MarkerProblem | null {
  const name = m.name.trim();
  if (!name) return "empty_name";
  if (name.length > MARKER_NAME_MAX) return "name_too_long";
  if (!Number.isFinite(m.t_ms) || m.t_ms < 0 || (durationMs != null && m.t_ms > durationMs) || m.t_ms > LIMITS.maxDurationMs) return "out_of_range";
  if (count >= LIMITS.maxMarkers) return "too_many";
  return null;
}

/**
 * Adds or replaces a marker: times round to 0.1 s, a marker within 100 ms of another
 * replaces it, the list stays in time order. Throws nothing; returns the list as-is
 * when the marker is invalid.
 */
export function upsertMarker(list: readonly DraftMarker[], m: { t_ms: number; name: string }, durationMs: number | null): DraftMarker[] {
  const t = Math.round(m.t_ms / 100) * 100;
  const rest = list.filter((x) => Math.abs(x.t_ms - t) >= MARKER_MERGE_MS);
  if (markerProblem({ t_ms: t, name: m.name }, durationMs, rest.length)) return [...list];
  return [...rest, { t_ms: t, name: m.name.trim() }].sort((a, b) => a.t_ms - b.t_ms);
}

/** Cleans markers loaded from a draft: valid ones only, de-duplicated, sorted. */
export function cleanMarkers(raw: unknown, durationMs: number | null): DraftMarker[] {
  if (!Array.isArray(raw)) return [];
  let out: DraftMarker[] = [];
  for (const r of raw) {
    const p = markerSchema.safeParse(r);
    if (p.success) out = upsertMarker(out, p.data, durationMs);
  }
  return out;
}
