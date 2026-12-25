"use client";

import { DCHost } from "./legacy/dc";
import { UvLogic } from "./legacy/logic";
import { Template } from "./legacy/Template";
import type { AppRoute } from "@/lib/routes";

export function UvApp({ route }: { route: AppRoute }) {
  return <DCHost Logic={UvLogic} Template={Template} logicProps={{ route }} />;
}
