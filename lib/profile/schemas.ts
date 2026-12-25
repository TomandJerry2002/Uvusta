import { z } from "zod";
import { handleProblem, normalizeHandle } from "./handle";
import { MIN_TOPICS, ROLE_VALUES, TOPIC_SLUGS } from "@/lib/onboarding/options";

export const handleSchema = z
  .string()
  .transform(normalizeHandle)
  .superRefine((h, ctx) => {
    const problem = handleProblem(h);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  });

export const onboardingSchema = z.object({
  displayName: z.string().trim().min(1).max(40),
  handle: handleSchema,
  role: z.enum(ROLE_VALUES),
  studio: z.string().trim().max(60).default(""),
  topics: z
    .array(z.enum(TOPIC_SLUGS))
    .transform((t) => [...new Set(t)])
    .refine((t) => t.length >= MIN_TOPICS, { message: "too_few_topics" }),
});
export type OnboardingInput = z.input<typeof onboardingSchema>;

export const settingsSchema = z
  .object({
    theme: z.enum(["dark", "light", "system"]).optional(),
    pageTransitions: z.boolean().optional(),
  })
  .refine((s) => s.theme !== undefined || s.pageTransitions !== undefined, { message: "empty" });
export type SettingsInput = z.input<typeof settingsSchema>;

export const avatarPathSchema = z
  .string()
  .regex(/^[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,80}$/)
  .nullable();
