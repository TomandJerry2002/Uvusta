// Upload limits. The database enforces the same numbers (public.upload_limits() in the
// core-loop migration); tests/db/core.test.ts checks the two agree.
export const LIMITS = {
  /** Largest file accepted, in bytes (500 MB). */
  maxBytes: 524_288_000,
  /** Longest edit, in milliseconds (10 minutes). Checked when the video is processed. */
  maxDurationMs: 600_000,
  /** New videos (uploads and link imports) per user in any 24 hours. */
  uploadsPerDay: 20,
  /** Markers per edit. */
  maxMarkers: 50,
} as const;

export const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"] as const;

export const LIMIT_MESSAGES = {
  too_big: "That video is over 500 MB. Export a smaller version and try again.",
  wrong_type: "That file is not a video. Use MP4, MOV or WebM.",
  too_long: "That video is over 10 minutes. Trim it and try again.",
  daily_upload_limit: "You’ve added 20 videos today. Try again tomorrow.",
} as const;
