import { notFound } from "next/navigation";
import { UvApp } from "@/components/uv/UvApp";
import { parseAppPath } from "@/lib/routes";

export default async function Page(props: PageProps<"/[[...slug]]">) {
  const { slug } = await props.params;
  const route = parseAppPath("/" + (slug ?? []).join("/"));
  if (!route) notFound();
  return <UvApp route={route} />;
}
