// Handle rules, input validation and the profile Server Actions (Supabase mocked).
import { normalizeHandle, handleProblem, suggestHandle, HANDLE_MESSAGES } from "@/lib/profile/handle";
import { onboardingSchema, settingsSchema } from "@/lib/profile/schemas";

vi.mock("server-only", () => ({}));

const rpc = vi.fn();
const update = vi.fn();
const remove = vi.fn();
let signedIn = true;
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getClaims: async () => ({ data: signedIn ? { claims: { sub: "11111111-1111-1111-1111-111111111111" } } : null }) },
    rpc,
    from: () => ({ update: (patch: unknown) => ({ eq: (col: string, id: string) => update(patch, col, id) }) }),
    storage: { from: () => ({ remove }) },
  })),
}));

const { saveOnboarding, checkHandle, saveSettings, setAvatar } = await import("@/lib/profile/actions");
const UID = "11111111-1111-1111-1111-111111111111";
const answers = { displayName: " Kaito ", handle: "@Kaito.Cuts", role: "motion_designer" as const, studio: "", topics: ["transitions", "speed-ramps", "film-looks"] as ("transitions" | "speed-ramps" | "film-looks")[] };
const row = { id: UID, handle: "kaito.cuts", display_name: "Kaito", avatar_url: null, avatar_path: null, role: "motion_designer", studio: null, theme: "dark", page_transitions: true, onboarded_at: "2026-12-25T00:00:00Z", topics: ["transitions"] };

beforeEach(() => {
  rpc.mockReset();
  update.mockReset();
  remove.mockReset();
  signedIn = true;
});

describe("handles", () => {
  it("normalizes what people type", () => {
    expect(normalizeHandle("  @Kaito.Cuts ")).toBe("kaito.cuts");
    expect(normalizeHandle("@@noor")).toBe("noor");
  });
  it("explains what's wrong", () => {
    expect(handleProblem("k")).toBe("too_short");
    expect(handleProblem("k".repeat(31))).toBe("too_long");
    expect(handleProblem("kai to")).toBe("characters");
    expect(handleProblem(".kai")).toBe("edges");
    expect(handleProblem("kai..to")).toBe("double_dot");
    expect(handleProblem("settings")).toBe("reserved");
    expect(handleProblem("kaito.cuts")).toBeNull();
    expect(HANDLE_MESSAGES.taken).toBe("That handle is taken");
  });
  it("suggests handles from names", () => {
    expect(suggestHandle("Kaito Cuts")).toBe("kaito.cuts");
    expect(suggestHandle("Zoë Müller-Lüdenscheidt")).toBe("zoe.muller.ludenscheidt");
    expect(suggestHandle("李")).toBe("");
    expect(suggestHandle("Admin")).toBe("");
  });
});

describe("validation", () => {
  it("accepts complete answers and tidies them", () => {
    const v = onboardingSchema.parse({ ...answers, topics: [...answers.topics, "transitions"] });
    expect(v).toMatchObject({ displayName: "Kaito", handle: "kaito.cuts", topics: ["transitions", "speed-ramps", "film-looks"] });
  });
  it("rejects too few topics, unknown topics or roles, bad handles and long names", () => {
    expect(onboardingSchema.safeParse({ ...answers, topics: ["transitions", "speed-ramps"] }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...answers, topics: ["transitions", "speed-ramps", "nope"] }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...answers, role: "astronaut" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...answers, handle: "a..b" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...answers, displayName: "x".repeat(41) }).success).toBe(false);
  });
  it("settings need at least one known value", () => {
    expect(settingsSchema.safeParse({}).success).toBe(false);
    expect(settingsSchema.safeParse({ theme: "sepia" }).success).toBe(false);
    expect(settingsSchema.safeParse({ theme: "system" }).success).toBe(true);
  });
});

describe("saveOnboarding", () => {
  it("saves through complete_onboarding with clean values", async () => {
    rpc.mockResolvedValue({ data: row, error: null });
    const res = await saveOnboarding(answers);
    expect(rpc).toHaveBeenCalledWith("complete_onboarding", {
      p_display_name: "Kaito",
      p_handle: "kaito.cuts",
      p_role: "motion_designer",
      p_studio: "",
      p_topics: ["transitions", "speed-ramps", "film-looks"],
    });
    expect(res).toMatchObject({ ok: true, profile: { handle: "kaito.cuts", onboarded: true } });
  });
  it("reports a taken handle (unique violation)", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "23505", message: "duplicate key" } });
    expect(await saveOnboarding(answers)).toEqual({ ok: false, error: "handle_taken" });
  });
  it("refuses when signed out or when the answers are invalid, without calling the database", async () => {
    signedIn = false;
    expect(await saveOnboarding(answers)).toEqual({ ok: false, error: "not_signed_in" });
    signedIn = true;
    expect(await saveOnboarding({ ...answers, topics: ["transitions"] })).toEqual({ ok: false, error: "invalid" });
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("checkHandle", () => {
  it("answers locally for rule problems, asks the database otherwise", async () => {
    expect(await checkHandle("a..b")).toEqual({ handle: "a..b", available: false, problem: "double_dot" });
    expect(rpc).not.toHaveBeenCalled();
    rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(await checkHandle("@Kaito.Cuts")).toEqual({ handle: "kaito.cuts", available: false, problem: "taken" });
    expect(rpc).toHaveBeenCalledWith("handle_available", { p_handle: "kaito.cuts" });
    rpc.mockResolvedValueOnce({ data: true, error: null });
    expect(await checkHandle("someone.new")).toEqual({ handle: "someone.new", available: true, problem: null });
  });
});

describe("saveSettings", () => {
  it("updates only the caller's row with the given settings", async () => {
    update.mockResolvedValue({ error: null });
    expect(await saveSettings({ theme: "light", pageTransitions: false })).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith({ theme: "light", page_transitions: false }, "id", UID);
  });
  it("needs a session", async () => {
    signedIn = false;
    expect(await saveSettings({ theme: "light" })).toEqual({ ok: false, error: "not_signed_in" });
  });
});

describe("setAvatar", () => {
  it("accepts only files in the caller's folder, then removes the replaced file", async () => {
    expect(await setAvatar("22222222-2222-2222-2222-222222222222/1.webp")).toEqual({ ok: false, error: "invalid" });
    expect(await setAvatar("../../etc/passwd")).toEqual({ ok: false, error: "invalid" });
    rpc.mockResolvedValueOnce({ data: `${UID}/old.webp`, error: null }).mockResolvedValueOnce({ data: { ...row, avatar_path: `${UID}/new.webp` }, error: null });
    const res = await setAvatar(`${UID}/new.webp`);
    expect(rpc).toHaveBeenNthCalledWith(1, "set_avatar_path", { p_path: `${UID}/new.webp` });
    expect(remove).toHaveBeenCalledWith([`${UID}/old.webp`]);
    expect(res).toMatchObject({ ok: true, profile: { hasUploadedAvatar: true } });
  });
});
