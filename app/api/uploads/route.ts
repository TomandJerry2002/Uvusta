import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getVideoProvider, videoProviderConfigured } from "@/lib/video/provider";
import { startUpload } from "@/lib/video/uploads";

const STATUS = { invalid: 400, too_big: 413, wrong_type: 415, daily_upload_limit: 429, unavailable: 400, unsupported_link: 400, failed: 502 } as const;

// Starts a resumable direct upload: checks the limits, creates the video row, returns
// the provider URL the browser sends the file to (with @mux/upchunk).
export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "not_signed_in" }, { status: 401 });
  const admin = createSupabaseAdminClient();
  if (!admin || !videoProviderConfigured()) return NextResponse.json({ error: "uploads_unavailable" }, { status: 503 });
  const body = await request.json().catch(() => null);
  const res = await startUpload(body, { userId, origin: new URL(request.url).origin, admin, provider: await getVideoProvider() });
  return res.ok ? NextResponse.json(res) : NextResponse.json({ error: res.error }, { status: STATUS[res.error] });
}
