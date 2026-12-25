"use client";

import { DCHost } from "./legacy/dc";
import { UvLogic } from "./legacy/logic";
import { Template } from "./legacy/Template";
import { browserApi, type UvApi } from "./api";
import type { AppRoute } from "@/lib/routes";
import type { Session } from "@/lib/profile/types";
import type { EditDetail } from "@/lib/data/types";
import type { BrowseData, SearchPage } from "@/lib/search/types";
import type { FeedQuery } from "@/lib/search/url";

export type UvAppProps = {
  route: AppRoute;
  session: Session;
  /** The visitor skipped or finished the intro on this device before. */
  introSeen: boolean;
  /** Supabase is configured, so sign-in can work. */
  authEnabled: boolean;
  initial: { signin: string | null; onb: boolean; authError: string | null };
  /** The feed's first page for `query`, or null when it couldn't load. */
  feed: SearchPage | null;
  /** The search, facet or colours in the URL (empty for the plain feed). */
  query: FeedQuery;
  /** Browse tabs and the Filter panel: facet values, thumbnails, trending editors. */
  browse: BrowseData | null;
  /** The edit page's edit, when the URL is /e/:id. */
  detail: EditDetail | null;
  /** No backend: the prototype's sample edits and boards are shown. */
  demo: boolean;
  api?: UvApi;
};

export type UvLogicProps = Omit<UvAppProps, "api"> & { api: UvApi };

export function UvApp({ api = browserApi, ...props }: UvAppProps) {
  return <DCHost Logic={UvLogic} Template={Template} logicProps={{ ...props, api }} />;
}
