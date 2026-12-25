import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { UvApp } from "@/components/uv/UvApp";
import { parseAppPath } from "@/lib/routes";
import { getSession } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/redirect";
import { supabaseEnv } from "@/lib/supabase/env";
import { getEditDetail } from "@/lib/data/edits";
import { browseData, feedPage } from "@/lib/search";
import { EMPTY_QUERY, parseFeedQuery } from "@/lib/search/url";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

export default async function Page(props: PageProps<"/[[...slug]]">) {
  const { slug } = await props.params;
  const route = parseAppPath("/" + (slug ?? []).join("/"));
  if (!route) notFound();

  const sp = await props.searchParams;
  const signin = one(sp.signin);
  // The feed's query lives in the URL on the home screen (/?q=, /?tq=, /?color=).
  const query = route.view === "grid" ? parseFeedQuery(sp) : EMPTY_QUERY;
  const [session, jar, feed, browse, detail] = await Promise.all([
    getSession(),
    cookies(),
    // A failed first page renders the error state; the client can retry.
    feedPage(query).catch(() => null),
    browseData().catch(() => null),
    route.view === "detail" && route.id ? getEditDetail(route.id) : Promise.resolve(null),
  ]);
  if (route.view === "detail" && !detail) notFound();

  return (
    <UvApp
      route={route}
      session={session}
      introSeen={jar.get("uv-intro")?.value === "seen"}
      authEnabled={supabaseEnv() !== null}
      feed={feed}
      query={query}
      browse={browse}
      detail={detail}
      demo={supabaseEnv() === null}
      initial={{
        // ?signin=/saved: a signed-out visit to an account-only screen (see proxy.ts).
        signin: signin ? safeNextPath(signin) : null,
        // ?onb=1: back from Google during onboarding; continue with the questions.
        onb: one(sp.onb) === "1",
        authError: one(sp.auth_error),
      }}
    />
  );
}
