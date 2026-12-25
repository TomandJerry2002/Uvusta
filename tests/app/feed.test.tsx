// @vitest-environment jsdom
// The feed, search and browse in the real app UI against a fake searchEdits():
// infinite scroll, loading / empty / error states, suggestions, URL sync, colour search.
import { render, screen, fireEvent, waitFor, cleanup, act } from "@testing-library/react";
import type { UvApi } from "@/components/uv/api";
import type { EditCard } from "@/lib/data/types";
import type { SearchInput, SearchPage, Suggestion } from "@/lib/search/types";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/profile/actions", () => ({ checkHandle: vi.fn(), saveOnboarding: vi.fn(), saveSettings: vi.fn(), setAvatar: vi.fn() }));

const { UvApp } = await import("@/components/uv/UvApp");
const { demoEdits } = await import("@/lib/data/demo");
const { MemorySearch } = await import("@/lib/search/memory");

// The grid's scroll sentinel: tests "scroll" by firing the observer.
let observed: ((entries: { isIntersecting: boolean }[]) => void) | null = null;
beforeAll(() => {
  window.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
  window.scrollTo = (() => {}) as typeof window.scrollTo;
  window.IntersectionObserver = class {
    constructor(cb: (e: { isIntersecting: boolean }[]) => void) { observed = cb; }
    observe() {}
    disconnect() {}
    unobserve() {}
    takeRecords() { return []; }
  } as unknown as typeof IntersectionObserver;
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

/** 40 published edits (the 16 samples, repeated with new ids). */
const many: EditCard[] = Array.from({ length: 40 }, (_, i) => {
  const base = demoEdits()[i % 16];
  return { ...base, id: "e" + i, publicId: "pub" + String(i).padStart(4, "0"), t: base.t + " #" + i, publishedAt: new Date(Date.now() - i * 3600_000).toISOString() };
});
const mem = new MemorySearch(many);

function deferred<T>() {
  let resolve!: (v: T) => void, reject!: (e: unknown) => void;
  const promise = new Promise<T>((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}

function fakeApi(over: Partial<UvApi> = {}) {
  return {
    providers: [], authAvailable: () => true, signIn: vi.fn(), signOut: vi.fn(), checkHandle: vi.fn(), saveOnboarding: vi.fn(), saveSettings: vi.fn(),
    uploadAvatar: vi.fn(), revertToGoogleAvatar: vi.fn(), markIntroSeen: vi.fn(), fetchEdit: vi.fn(async () => null), listDrafts: vi.fn(async () => []),
    saveDraft: vi.fn(), deleteDraft: vi.fn(), getVideo: vi.fn(), publishDraft: vi.fn(), requestUpload: vi.fn(), sendFile: vi.fn(), importLink: vi.fn(),
    searchEdits: vi.fn(async (input: SearchInput) => mem.search(input)),
    suggest: vi.fn(async (q: string) => mem.suggest(q)),
    ...over,
  } as unknown as UvApi & { searchEdits: ReturnType<typeof vi.fn>; suggest: ReturnType<typeof vi.fn> };
}

function renderApp(o: { feed?: SearchPage | null; api?: ReturnType<typeof fakeApi>; query?: { q: string; facet: null; colours: string[] } } = {}) {
  const api = o.api ?? fakeApi();
  render(
    <UvApp
      route={{ view: "grid" }}
      session={null}
      introSeen
      authEnabled
      initial={{ signin: null, onb: false, authError: null }}
      feed={o.feed === undefined ? mem.search({}) : o.feed}
      query={o.query ?? { q: "", facet: null, colours: [] }}
      browse={mem.browse()}
      detail={null}
      demo={false}
      api={api}
    />,
  );
  return api;
}
const tiles = () => document.querySelectorAll("main article.uv-tile").length;
const scrollToEnd = () => act(() => observed?.([{ isIntersecting: true }]));
const T = { timeout: 3000 };

describe("infinite scroll", () => {
  it("renders the server's first page, then loads the next pages with skeletons", async () => {
    const pending = deferred<SearchPage>();
    const api = fakeApi();
    api.searchEdits.mockImplementationOnce(() => pending.promise);
    renderApp({ api });
    expect(tiles()).toBe(16);
    expect(screen.queryByText("✦ You’ve reached the edge of this sky.")).toBeNull();

    scrollToEnd();
    expect(api.searchEdits).toHaveBeenCalledWith({ cursor: "o:16" });
    // Skeletons in the grid's shapes while the page loads.
    expect(document.querySelectorAll("main .uv-sk").length).toBe(3);
    scrollToEnd(); // no second request while one is in flight
    expect(api.searchEdits).toHaveBeenCalledTimes(1);

    await act(async () => pending.resolve(mem.search({ cursor: "o:16" })));
    expect(tiles()).toBe(32);
    expect(document.querySelectorAll("main .uv-sk").length).toBe(0);

    scrollToEnd();
    await waitFor(() => expect(tiles()).toBe(40), T);
    expect(screen.getByText("✦ You’ve reached the edge of this sky.")).toBeTruthy();
    scrollToEnd();
    expect(api.searchEdits).toHaveBeenCalledTimes(2); // nothing more to load
  });

  it("keeps what's shown when a later page fails, and retries", async () => {
    const api = fakeApi();
    api.searchEdits.mockRejectedValueOnce(new Error("offline"));
    renderApp({ api });
    scrollToEnd();
    await screen.findByText("Couldn’t load more edits.", {}, T);
    expect(tiles()).toBe(16);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(tiles()).toBe(32), T);
    expect(screen.queryByText("Couldn’t load more edits.")).toBeNull();
  });
});

describe("loading, empty and error states", () => {
  it("shows the error state when the first page couldn't load, and retries", async () => {
    const api = renderApp({ feed: null });
    expect(screen.getByRole("alert").textContent).toContain("Couldn’t load edits.");
    expect(tiles()).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(tiles()).toBe(16), T);
    expect(api.searchEdits).toHaveBeenCalledWith({ cursor: null });
  });

  it("shows skeletons while a search loads, then results or the empty state", async () => {
    const pending = deferred<SearchPage>();
    const api = fakeApi();
    api.searchEdits.mockImplementationOnce(() => pending.promise);
    renderApp({ api });
    const box = screen.getByRole("textbox", { name: "Search edits, techniques or editors" });
    fireEvent.change(box, { target: { value: "zzz nothing" } });
    fireEvent.submit(box.closest("form")!);
    expect(screen.getByRole("status", { name: "Loading edits" })).toBeTruthy();
    expect(api.searchEdits).toHaveBeenLastCalledWith({ q: "zzz nothing", cursor: null });
    await act(async () => pending.resolve({ edits: [], next: null, pinned: [] }));
    expect(screen.getByText("Nothing in this part of the sky yet. Try a technique, like “speed ramp”.")).toBeTruthy();
    expect(window.location.search).toBe("?q=zzz+nothing");
  });

  it("ignores a slow answer to an older search", async () => {
    const slow = deferred<SearchPage>();
    const api = fakeApi();
    api.searchEdits.mockImplementationOnce(() => slow.promise);
    renderApp({ api });
    const box = screen.getByRole("textbox", { name: "Search edits, techniques or editors" });
    fireEvent.change(box, { target: { value: "first" } });
    fireEvent.submit(box.closest("form")!);
    fireEvent.change(box, { target: { value: "Datamosh" } });
    fireEvent.submit(box.closest("form")!);
    await waitFor(() => expect(tiles()).toBeGreaterThan(0), T);
    const n = tiles();
    await act(async () => slow.resolve({ edits: [], next: null, pinned: [] }));
    expect(tiles()).toBe(n);
  });
});

describe("suggestions", () => {
  it("suggests while typing and opens the facet or edit picked", async () => {
    const api = fakeApi();
    renderApp({ api });
    const box = screen.getByRole("textbox", { name: "Search edits, techniques or editors" });
    fireEvent.focus(box);
    expect(screen.getByText("Ideas for you")).toBeTruthy();
    fireEvent.change(box, { target: { value: "s" } });
    expect(api.suggest).not.toHaveBeenCalled(); // too short
    fireEvent.change(box, { target: { value: "spe" } });
    await screen.findByText("Suggestions", {}, T);
    expect(api.suggest).toHaveBeenCalledTimes(1);
    expect(api.suggest).toHaveBeenCalledWith("spe");
    expect(screen.queryByText("Ideas for you")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Speed Ramping\s*Technique/ }));
    await waitFor(() => expect(api.searchEdits).toHaveBeenLastCalledWith({ facet: { k: "tq", v: "Speed Ramping" }, cursor: null }), T);
    expect(window.location.search).toBe("?tq=Speed+Ramping");
  });

  it("drops suggestions for text that has since changed", async () => {
    const slow = deferred<Suggestion[]>();
    const api = fakeApi();
    api.suggest.mockImplementationOnce(() => slow.promise);
    renderApp({ api });
    const box = screen.getByRole("textbox", { name: "Search edits, techniques or editors" });
    fireEvent.change(box, { target: { value: "spe" } });
    await waitFor(() => expect(api.suggest).toHaveBeenCalledTimes(1), T);
    fireEvent.change(box, { target: { value: "x" } });
    await act(async () => slow.resolve(mem.suggest("spe")));
    expect(screen.queryByText("Suggestions")).toBeNull();
  });
});

describe("browse, filter and colour", () => {
  it("browse tabs and the Filter panel search by facet", async () => {
    const api = fakeApi();
    renderApp({ api });
    fireEvent.click(screen.getAllByRole("button", { name: "Categories" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Music Videos" }));
    await waitFor(() => expect(api.searchEdits).toHaveBeenLastCalledWith({ facet: { k: "cat", v: "Music Videos" }, cursor: null }), T);
    expect(window.location.search).toBe("?cat=Music+Videos");
    await waitFor(() => expect(tiles()).toBe(mem.search({ facet: { k: "cat", v: "Music Videos" } }).edits.length), T);
  });

  it("colour search sends the picked colours and offers the colour empty state", async () => {
    const api = fakeApi();
    api.searchEdits.mockImplementation(async (input: SearchInput) => (input.colours ? { edits: [], next: null, pinned: [] } : mem.search(input)));
    renderApp({ api });
    fireEvent.click(screen.getByRole("button", { name: "Search by colour" }));
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(api.searchEdits).toHaveBeenLastCalledWith({ colours: ["#000000"], cursor: null }), T);
    await screen.findByText("No edits in these colours yet. Try a nearby shade, or fewer colours.", {}, T);
    expect(window.location.search).toBe("?color=000000");
  });

  it("starts from the query in the URL and follows back/forward", async () => {
    const api = fakeApi();
    window.history.replaceState(null, "", "/?q=Datamosh");
    renderApp({ api, feed: mem.search({ q: "Datamosh" }), query: { q: "Datamosh", facet: null, colours: [] } });
    expect((screen.getByRole("textbox", { name: "Search edits, techniques or editors" }) as HTMLInputElement).value).toBe("Datamosh");
    expect(api.searchEdits).not.toHaveBeenCalled();
    window.history.pushState(null, "", "/");
    act(() => { window.dispatchEvent(new PopStateEvent("popstate")); });
    await waitFor(() => expect(api.searchEdits).toHaveBeenLastCalledWith({ cursor: null }), T);
  });
});
