import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { UvApp } from "@/components/uv/UvApp";
import { parseAppPath } from "@/lib/routes";
import { getSession } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/redirect";
import { supabaseEnv } from "@/lib/supabase/env";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

export default async function Page(props: PageProps<"/[[...slug]]">) {
  const { slug } = await props.params;
  const route = parseAppPath("/" + (slug ?? []).join("/"));
  if (!route) notFound();

  const sp = await props.searchParams;
  const signin = one(sp.signin);
  const [session, jar] = await Promise.all([getSession(), cookies()]);

  return (
    <UvApp
      route={route}
      session={session}
      introSeen={jar.get("uv-intro")?.value === "seen"}
      authEnabled={supabaseEnv() !== null}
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
