// The onboarding choices. Labels are the prototype's copy; values are what the
// database stores (public.user_role and public.topics in the profiles migration).

export const ROLE_OPTIONS = [
  { label: "Video Editor", value: "video_editor" },
  { label: "Motion Designer", value: "motion_designer" },
  { label: "Colorist", value: "colorist" },
  { label: "Director", value: "director" },
  { label: "Creative Director", value: "creative_director" },
  { label: "Producer", value: "producer" },
  { label: "Other", value: "other" },
] as const;

export type RoleValue = (typeof ROLE_OPTIONS)[number]["value"];
export const ROLE_VALUES = ROLE_OPTIONS.map((r) => r.value) as [RoleValue, ...RoleValue[]];

export const TOPIC_OPTIONS = [
  { label: "Transitions", slug: "transitions" },
  { label: "Speed ramps", slug: "speed-ramps" },
  { label: "Kinetic type", slug: "kinetic-type" },
  { label: "Color grading", slug: "color-grading" },
  { label: "Music videos", slug: "music-videos" },
  { label: "Short-form", slug: "short-form" },
  { label: "Documentary", slug: "documentary" },
  { label: "Motion graphics", slug: "motion-graphics" },
  { label: "3D & CGI", slug: "3d-cgi" },
  { label: "Glitch & datamosh", slug: "glitch-datamosh" },
  { label: "Title sequences", slug: "title-sequences" },
  { label: "Film looks", slug: "film-looks" },
] as const;

export type TopicSlug = (typeof TOPIC_OPTIONS)[number]["slug"];
export const TOPIC_SLUGS = TOPIC_OPTIONS.map((t) => t.slug) as [TopicSlug, ...TopicSlug[]];
export const MIN_TOPICS = 3;

export const roleLabel = (value: string | null | undefined) => ROLE_OPTIONS.find((r) => r.value === value)?.label ?? "";
export const roleValue = (label: string) => ROLE_OPTIONS.find((r) => r.label === label)?.value ?? null;
export const topicLabels = (slugs: readonly string[]) =>
  TOPIC_OPTIONS.filter((t) => slugs.includes(t.slug)).map((t) => t.label);
export const topicSlugs = (labels: readonly string[]) =>
  labels.map((l) => TOPIC_OPTIONS.find((t) => t.label === l)?.slug).filter((s): s is TopicSlug => !!s);
