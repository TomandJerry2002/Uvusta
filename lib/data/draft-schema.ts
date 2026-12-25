import { z } from "zod";
import { LIMITS } from "@/lib/limits";
import { markerSchema } from "./markers";

// What a draft holds: the Add an edit form, autosaved.
export const draftPayloadSchema = z.object({
  title: z.string().max(80).default(""),
  description: z.string().max(500).default(""),
  original_link: z.string().max(500).default(""),
  credit_name: z.string().max(80).default(""),
  format: z.enum(["landscape", "portrait", "square"]).optional(),
  markers: z.array(markerSchema).max(LIMITS.maxMarkers).default([]),
  rights: z.boolean().default(false),
});
export type DraftPayload = z.infer<typeof draftPayloadSchema>;
