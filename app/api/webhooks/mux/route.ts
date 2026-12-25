import { NextResponse } from "next/server";
import { getVideoProvider, WebhookSignatureError } from "@/lib/video/provider";
import { handleVideoEvent } from "@/lib/video/webhook";
import { supabaseVideoStore } from "@/lib/video/store";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { coloursFromImageUrl } from "@/lib/color/extract";

// Mux → us: upload finished, asset ready (playback id, length, size), or failed.
// The signature is verified before anything is read. A 5xx makes Mux retry.
export async function POST(request: Request) {
  const raw = await request.text();
  const provider = await getVideoProvider();
  let event;
  try {
    event = await provider.parseWebhook(raw, request.headers);
  } catch (e) {
    if (e instanceof WebhookSignatureError) return NextResponse.json({ error: "invalid signature" }, { status: 400 });
    throw e;
  }
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "database not configured" }, { status: 503 });
  try {
    const outcome = await handleVideoEvent(event, {
      store: supabaseVideoStore(admin),
      deleteAsset: (id) => provider.deleteAsset(id),
      thumbnailUrl: (pid, opts) => provider.thumbnailUrl(pid, opts),
      colours: (url) => coloursFromImageUrl(url),
    });
    return NextResponse.json({ ok: true, outcome });
  } catch (e) {
    console.error("[mux webhook]", event.type, e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
