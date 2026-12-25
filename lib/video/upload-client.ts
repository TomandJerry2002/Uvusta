"use client";

import { LIMIT_MESSAGES } from "@/lib/limits";

// The browser half of uploading: ask our server for a direct-upload URL (limits are
// checked there), then send the file in resumable chunks straight to the provider.

const MESSAGES: Record<string, string> = {
  ...LIMIT_MESSAGES,
  not_signed_in: "Sign in again to upload.",
  uploads_unavailable: "Uploads aren’t set up on this server yet.",
  imports_unavailable: "Link imports aren’t set up on this server yet.",
  unsupported_link: "Paste a YouTube or Vimeo link.",
  unavailable: "That video is private or unavailable. Check the link.",
  invalid: "That didn’t work. Try again.",
  failed: "That didn’t work. Try again.",
};
export const uploadMessage = (code: string) => MESSAGES[code] ?? MESSAGES.failed;

export type StartedUpload = { ok: true; videoId: string; uploadUrl: string } | { ok: false; error: string };

export async function requestUpload(file: File): Promise<StartedUpload> {
  try {
    const res = await fetch("/api/uploads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ filename: file.name, size: file.size, type: file.type }),
    });
    const j = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, videoId: j.videoId, uploadUrl: j.uploadUrl } : { ok: false, error: j.error ?? "failed" };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export type UploadHandle = { abort(): void };

/** Sends the file in chunks (resumable, retries on network blips). */
export function sendFile(
  url: string,
  file: File,
  on: { progress(pct: number): void; done(): void; error(message: string): void },
): UploadHandle {
  let aborted = false;
  let up: { abort(): void } | null = null;
  import("@mux/upchunk").then(({ createUpload }) => {
    if (aborted) return;
    const u = createUpload({ endpoint: url, file, chunkSize: 16384 });
    up = u;
    u.on("progress", (e: CustomEvent<number>) => on.progress(Math.max(0, Math.min(100, Math.round(e.detail)))));
    u.on("success", () => on.done());
    u.on("error", () => on.error("The upload stopped. Check your connection and try again."));
  });
  return {
    abort() {
      aborted = true;
      up?.abort();
    },
  };
}

export type ImportedLink = {
  ok: true;
  videoId: string;
  source: "youtube" | "vimeo";
  externalId: string;
  url: string;
  vertical: boolean;
  info: { title: string; authorName: string | null; thumbnailUrl: string | null; durationMs: number | null; width: number | null; height: number | null };
};

export async function importLink(url: string): Promise<ImportedLink | { ok: false; error: string }> {
  try {
    const res = await fetch("/api/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url }) });
    const j = await res.json().catch(() => ({}));
    return res.ok ? (j as ImportedLink) : { ok: false, error: j.error ?? "failed" };
  } catch {
    return { ok: false, error: "failed" };
  }
}
