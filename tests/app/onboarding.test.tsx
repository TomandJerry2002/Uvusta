// @vitest-environment jsdom
// The onboarding and account flows in the real app UI (ported prototype + phase 1),
// with the outside world (Supabase, Server Actions) replaced by a fake api.
import { render, screen, fireEvent, within, waitFor, cleanup } from "@testing-library/react";
import type { UvApi } from "@/components/uv/api";
import type { MyProfile, Session } from "@/lib/profile/types";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/profile/actions", () => ({ checkHandle: vi.fn(), saveOnboarding: vi.fn(), saveSettings: vi.fn(), setAvatar: vi.fn() }));

const { UvApp } = await import("@/components/uv/UvApp");
const { demoEdits } = await import("@/lib/data/demo");

// jsdom lacks these. Reduced motion makes the app skip its animations, as it does for
// people who ask for less motion.
beforeAll(() => {
  window.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
  window.scrollTo = (() => {}) as typeof window.scrollTo;
  window.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} takeRecords() { return []; } } as unknown as typeof IntersectionObserver;
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.className = "";
  window.history.replaceState(null, "", "/");
});

const profile = (over: Partial<MyProfile> = {}): MyProfile => ({
  id: "u1", handle: "kaito.cuts", displayName: "Kaito Cuts", avatarUrl: null, hasUploadedAvatar: false, googleAvatarUrl: null,
  role: null, studio: null, theme: "dark", pageTransitions: true, onboarded: false, topics: [], ...over,
});
const session = (over: Partial<MyProfile> = {}): Session => ({ user: { id: "u1", email: "k@example.com" }, profile: profile(over) });

function fakeApi(over: Partial<UvApi> = {}): UvApi & Record<string, ReturnType<typeof vi.fn>> {
  return {
    providers: [{ id: "google", label: "Continue with Google" }],
    authAvailable: () => true,
    signIn: vi.fn(async () => ({ error: null })),
    signOut: vi.fn(async () => {}),
    checkHandle: vi.fn(async (h: string) => ({ handle: h, available: h !== "taken.one", problem: h === "taken.one" ? ("taken" as const) : null })),
    saveOnboarding: vi.fn(async (input) => ({ ok: true as const, profile: profile({ displayName: String(input.displayName), handle: String(input.handle), onboarded: true }) })),
    saveSettings: vi.fn(async () => ({ ok: true as const })),
    uploadAvatar: vi.fn(),
    revertToGoogleAvatar: vi.fn(),
    markIntroSeen: vi.fn(),
    fetchEdit: vi.fn(async () => null),
    listDrafts: vi.fn(async () => []),
    saveDraft: vi.fn(async () => ({ ok: true as const, id: "00000000-0000-0000-0000-000000000001", updatedAt: new Date().toISOString() })),
    deleteDraft: vi.fn(async () => ({ ok: true })),
    getVideo: vi.fn(async () => null),
    publishDraft: vi.fn(async () => ({ ok: false as const, error: "failed" as const })),
    requestUpload: vi.fn(async () => ({ ok: false as const, error: "failed" })),
    sendFile: vi.fn(() => ({ abort() {} })),
    importLink: vi.fn(async () => ({ ok: false as const, error: "failed" })),
    ...over,
  } as never;
}

type Opts = { session?: Session; introSeen?: boolean; authEnabled?: boolean; onb?: boolean; signin?: string | null; authError?: string | null; api?: UvApi };
function renderApp(o: Opts = {}) {
  const api = o.api ?? fakeApi();
  render(
    <UvApp
      route={{ view: "grid" }}
      session={o.session ?? null}
      introSeen={o.introSeen ?? false}
      authEnabled={o.authEnabled ?? true}
      initial={{ signin: o.signin ?? null, onb: o.onb ?? false, authError: o.authError ?? null }}
      feed={{ edits: demoEdits(), next: null, pinned: [] }}
      query={{ q: "", facet: null, colours: [] }}
      browse={null}
      detail={null}
      demo
      api={api}
    />,
  );
  return api as ReturnType<typeof fakeApi>;
}
const card = () => screen.getByRole("dialog", { name: "Welcome to uvusta" });
const T = { timeout: 3000 };

describe("signed out", () => {
  it("Get started leads to Google sign-in, returning to the questions", async () => {
    const api = renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Get started" }));
    const google = await within(card()).findByRole("button", { name: "Continue with Google" });
    expect(within(card()).queryByRole("textbox", { name: "Your name" })).toBeNull();
    fireEvent.click(google);
    expect(api.signIn).toHaveBeenCalledWith("google", "/?onb=1");
    await within(card()).findByRole("button", { name: "Opening Google…" });
  });

  it("“I’ll explore on my own” skips everything and remembers it on this device", async () => {
    const api = renderApp();
    fireEvent.click(screen.getAllByRole("button", { name: "I’ll explore on my own" })[0]);
    await waitFor(() => expect(api.markIntroSeen).toHaveBeenCalled(), T);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Get started" })).toBeNull(), T);
    expect(api.saveOnboarding).not.toHaveBeenCalled();
    expect(api.signIn).not.toHaveBeenCalled();
  });

  it("returning visitors who skipped before go straight to the feed", () => {
    renderApp({ introSeen: true });
    expect(screen.queryByRole("button", { name: "Get started" })).toBeNull();
    expect(screen.queryByRole("dialog", { name: "Welcome to uvusta" })).toBeNull();
  });

  it("liking, saving, following, creating and boards ask to sign in first", async () => {
    const api = renderApp({ introSeen: true });
    const save = await screen.findAllByRole("button", { name: "Save" }, T);
    fireEvent.click(save[0]);
    const dialog = await screen.findByRole("dialog", { name: "Sign in to save edits" });
    expect(save[0].getAttribute("aria-pressed")).toBe("false"); // nothing was saved
    fireEvent.click(within(dialog).getByRole("button", { name: "Continue with Google" }));
    expect(api.signIn).toHaveBeenCalledWith("google", "/");
    fireEvent.click(within(dialog).getByRole("button", { name: "Not now" }));
    expect(screen.queryByRole("dialog", { name: "Sign in to save edits" })).toBeNull();

    fireEvent.click(screen.getAllByRole("button", { name: "Like" })[0]);
    expect(await screen.findByRole("dialog", { name: "Sign in to like edits" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));

    fireEvent.click(screen.getByRole("button", { name: "Create a new edit" }));
    const create = await screen.findByRole("dialog", { name: "Sign in to post your edit" });
    fireEvent.click(within(create).getByRole("button", { name: "Continue with Google" }));
    expect(api.signIn).toHaveBeenLastCalledWith("google", "/new");
  });

  it("arriving from a protected screen (?signin=/saved) opens the prompt for it", async () => {
    const api = renderApp({ signin: "/saved" });
    const d = await screen.findByRole("dialog", { name: "Sign in to see your boards" });
    fireEvent.click(within(d).getByRole("button", { name: "Continue with Google" }));
    expect(api.signIn).toHaveBeenCalledWith("google", "/saved");
  });

  it("settings stay on this device", async () => {
    const api = renderApp({ introSeen: true });
    fireEvent.click(screen.getByRole("button", { name: "Your profile and settings" }));
    fireEvent.click(await screen.findByRole("radio", { name: "Light" }));
    expect(localStorage.getItem("uv-theme")).toBe("light");
    expect(document.documentElement.classList.contains("uv-light")).toBe(true);
    expect(api.saveSettings).not.toHaveBeenCalled();
  });

  it("without Supabase configured, onboarding runs locally and saves nothing", async () => {
    const api = renderApp({ authEnabled: false });
    fireEvent.click(screen.getByRole("button", { name: "Get started" }));
    expect(await within(card()).findByRole("textbox", { name: "Your name" })).toBeTruthy();
    expect(api.signIn).not.toHaveBeenCalled();
  });
});

describe("signed in", () => {
  async function answerQuestions() {
    fireEvent.click(within(card()).getByRole("button", { name: "Continue" }));
    fireEvent.click(await within(card()).findByRole("button", { name: "Motion Designer" }));
    fireEvent.click(within(card()).getByRole("button", { name: "Continue" }));
    fireEvent.click(await within(card()).findByRole("button", { name: "Skip" }));
    for (const t of ["Transitions", "Speed ramps", "Film looks"]) fireEvent.click(await within(card()).findByRole("button", { name: t }));
    expect(within(card()).getByText(/of 3 picked/).textContent).toBe("3 of 3 picked");
    fireEvent.click(within(card()).getByRole("button", { name: "Continue" }));
  }

  it("back from Google: name prefilled, handle checked, answers saved, then hello", async () => {
    const api = renderApp({ session: session(), onb: true });
    const name = within(card()).getByRole("textbox", { name: "Your name" }) as HTMLInputElement;
    const handle = within(card()).getByRole("textbox", { name: "Your handle" }) as HTMLInputElement;
    expect(name.value).toBe("Kaito Cuts");
    expect(handle.value).toBe("kaito.cuts");

    // A taken handle blocks the step.
    fireEvent.change(handle, { target: { value: "@Taken.One" } });
    expect(handle.value).toBe("taken.one");
    expect(await within(card()).findByText("That handle is taken", {}, T)).toBeTruthy();
    fireEvent.click(within(card()).getByRole("button", { name: "Continue" }));
    expect(within(card()).getByRole("textbox", { name: "Your name" })).toBeTruthy(); // still on step 1

    // A rule problem is explained without asking the server.
    vi.mocked(api.checkHandle).mockClear();
    fireEvent.change(handle, { target: { value: "kai..to" } });
    expect(within(card()).getByText("No two dots in a row")).toBeTruthy();
    expect(api.checkHandle).not.toHaveBeenCalled();

    fireEvent.change(handle, { target: { value: "kaito_edits" } });
    expect(await within(card()).findByText("Available", {}, T)).toBeTruthy();

    await answerQuestions();
    await waitFor(() => expect(api.saveOnboarding).toHaveBeenCalledTimes(1), T);
    expect(api.saveOnboarding).toHaveBeenCalledWith({
      displayName: "Kaito Cuts",
      handle: "kaito_edits",
      role: "motion_designer",
      studio: "",
      topics: ["transitions", "speed-ramps", "film-looks"],
    });
    expect(await within(card()).findByRole("heading", { name: "Nice to meet you, Kaito Cuts" }, T)).toBeTruthy();
  });

  it("typing a name suggests a handle until the handle is edited", async () => {
    renderApp({ session: session(), onb: true });
    const name = within(card()).getByRole("textbox", { name: "Your name" });
    const handle = within(card()).getByRole("textbox", { name: "Your handle" }) as HTMLInputElement;
    fireEvent.change(name, { target: { value: "Zoë Müller" } });
    expect(handle.value).toBe("zoe.muller");
    fireEvent.change(handle, { target: { value: "zm" } });
    fireEvent.change(name, { target: { value: "Zoë M." } });
    expect(handle.value).toBe("zm");
  });

  it("a handle taken between the check and the save sends you back to step 1", async () => {
    const api = renderApp({ session: session(), onb: true, api: fakeApi({ saveOnboarding: vi.fn(async () => ({ ok: false as const, error: "handle_taken" as const })) }) });
    await answerQuestions();
    expect(await within(card()).findByText("That handle is taken", {}, T)).toBeTruthy();
    expect(within(card()).getByRole("textbox", { name: "Your handle" })).toBeTruthy();
    expect(api.saveOnboarding).toHaveBeenCalledTimes(1);
  });

  it("a failed save says so and lets you retry", async () => {
    const save = vi.fn().mockResolvedValueOnce({ ok: false, error: "failed" }).mockResolvedValueOnce({ ok: true, profile: profile({ onboarded: true }) });
    renderApp({ session: session(), onb: true, api: fakeApi({ saveOnboarding: save }) });
    await answerQuestions();
    expect(await within(card()).findByText("Couldn’t save your answers. Try again.", {}, T)).toBeTruthy();
    fireEvent.click(within(card()).getByRole("button", { name: "Continue" }));
    expect(await within(card()).findByRole("heading", { name: "Nice to meet you, Kaito Cuts" }, T)).toBeTruthy();
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("onboarded users skip the intro, and Replay intro restarts it at the questions", async () => {
    renderApp({ session: session({ onboarded: true, role: "colorist", topics: ["transitions", "film-looks", "3d-cgi"] }) });
    expect(screen.queryByRole("button", { name: "Get started" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Your profile and settings" }));
    fireEvent.click(await screen.findByRole("button", { name: "Replay" }));
    fireEvent.click(await screen.findByRole("button", { name: "Get started" }));
    const name = (await within(card()).findByRole("textbox", { name: "Your name" }, T)) as HTMLInputElement;
    expect(name.value).toBe("Kaito Cuts");
    fireEvent.click(within(card()).getByRole("button", { name: "Continue" }));
    // Previous answers are kept: Colorist is already chosen.
    expect((await within(card()).findByRole("button", { name: "Colorist" })).getAttribute("aria-pressed")).toBe("true");
  });

  it("settings save to the account", async () => {
    const api = renderApp({ session: session({ onboarded: true }) });
    fireEvent.click(screen.getByRole("button", { name: "Your profile and settings" }));
    fireEvent.click(await screen.findByRole("radio", { name: "System" }));
    expect(api.saveSettings).toHaveBeenCalledWith({ theme: "system" });
    fireEvent.click(screen.getByRole("switch", { name: "Page transitions" }));
    expect(api.saveSettings).toHaveBeenLastCalledWith({ pageTransitions: false });
    expect(localStorage.getItem("uv-pt")).toBe("off");
  });

  it("uses the account's theme on this device", () => {
    renderApp({ session: session({ onboarded: true, theme: "light" }) });
    expect(localStorage.getItem("uv-theme")).toBe("light");
    expect(document.documentElement.classList.contains("uv-light")).toBe(true);
  });

  it("shows the account in Settings and signs out", async () => {
    const api = renderApp({ session: session({ onboarded: true }) });
    fireEvent.click(screen.getByRole("button", { name: "Your profile and settings" }));
    expect(await screen.findByText("@kaito.cuts")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(api.signOut).toHaveBeenCalled();
  });

  it("uploads a profile photo", async () => {
    const upload = vi.fn(async () => ({ ok: true as const, profile: profile({ onboarded: true, avatarUrl: "https://cdn.example/a.webp", hasUploadedAvatar: true, googleAvatarUrl: "https://g.example/p" }) }));
    renderApp({ session: session({ onboarded: true }), api: fakeApi({ uploadAvatar: upload }) });
    fireEvent.click(screen.getByRole("button", { name: "Your profile and settings" }));
    const file = new File(["x"], "me.png", { type: "image/png" });
    fireEvent.change(await screen.findByLabelText("Upload a profile photo"), { target: { files: [file] } });
    await waitFor(() => expect(upload).toHaveBeenCalledWith(file, "u1"), T);
    expect(await screen.findByRole("button", { name: "Use Google photo" }, T)).toBeTruthy();
  });

  it("can like and save without a prompt", async () => {
    renderApp({ session: session({ onboarded: true }) });
    const save = await screen.findAllByRole("button", { name: "Save" }, T);
    fireEvent.click(save[0]);
    expect(screen.queryByRole("dialog", { name: /Sign in/ })).toBeNull();
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Saved" }).length).toBeGreaterThan(0));
  });

  it("explains a failed sign-in", async () => {
    renderApp({ authError: "exchange", introSeen: true });
    expect(await screen.findByText("Sign-in didn’t finish. Try again.")).toBeTruthy();
  });
});
