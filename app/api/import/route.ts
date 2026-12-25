import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { coloursFromImageUrl } from "@/lib/color/extract";
import { startImport } from "@/lib/video/uploads";

const STATUS = { invalid: 400, too_big: 413, wrong_type: 415, daily_upload_limit: 429, unavailable: 404, unsupported_link: 400, failed: 502 } as const;

// "Or bring it in from a link": reads a YouTube or Vimeo video's oEmbed record and
// creates the video row. The edit then plays in the provider's embedded player.
export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "not_signed_in" }, { status: 401 });
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "imports_unavailable" }, { status: 503 });
  const body = await request.json().catch(() => null);
  const res = await startImport(body, { userId, admin, colours: coloursFromImageUrl });
  return res.ok ? NextResponse.json(res) : NextResponse.json({ error: res.error }, { status: STATUS[res.error] });
}
