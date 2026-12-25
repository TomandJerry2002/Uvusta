import { safeNextPath, callbackUrl } from "@/lib/auth/redirect";
import { resolveOAuthCallback } from "@/lib/auth/callback";
import { protectedRedirect } from "@/lib/auth/guard";
import { AUTH_PROVIDERS, getProvider } from "@/lib/auth/providers";
import { isProtectedPath, parseAppPath, pathForRoute } from "@/lib/routes";

describe("safeNextPath", () => {
  it.each([
    ["/", "/"],
    ["/saved", "/saved"],
    ["/e/3?t=12#breakdown", "/e/3?t=12#breakdown"],
    ["/?onb=1", "/?onb=1"],
  ])("keeps the in-app path %s", (input, out) => expect(safeNextPath(input)).toBe(out));

  it.each([
    "https://evil.example/phish",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "evil.example",
    "",
    "/auth/callback?code=x",
    "/\u0000x",
  ])("rejects %s", (input) => expect(safeNextPath(input)).toBe("/"));

  it("falls back to a given default", () => expect(safeNextPath(null, "/galaxy")).toBe("/galaxy"));
});

describe("callbackUrl", () => {
  it("points at /auth/callback on this origin and carries a safe next path", () => {
    expect(callbackUrl("https://uvusta.app", "/?onb=1")).toBe("https://uvusta.app/auth/callback?next=%2F%3Fonb%3D1");
    expect(callbackUrl("http://localhost:3000", "https://evil.example")).toBe("http://localhost:3000/auth/callback?next=%2F");
  });
});

describe("resolveOAuthCallback", () => {
  const url = (q: string) => new URL("http://localhost:3000/auth/callback" + q);
  const ok = vi.fn(async () => ({ error: null }));

  beforeEach(() => ok.mockClear());

  it("exchanges the code and goes to the next path", async () => {
    expect(await resolveOAuthCallback(url("?code=abc&next=%2F%3Fonb%3D1"), ok)).toBe("/?onb=1");
    expect(ok).toHaveBeenCalledWith("abc");
  });

  it("goes home when next is missing or points off-site", async () => {
    expect(await resolveOAuthCallback(url("?code=abc"), ok)).toBe("/");
    expect(await resolveOAuthCallback(url("?code=abc&next=https%3A%2F%2Fevil.example"), ok)).toBe("/");
  });

  it("reports a cancelled consent screen without exchanging", async () => {
    expect(await resolveOAuthCallback(url("?error=access_denied&error_description=denied"), ok)).toBe("/?auth_error=cancelled");
    expect(ok).not.toHaveBeenCalled();
  });

  it("reports other provider errors, a missing code, and failed exchanges", async () => {
    expect(await resolveOAuthCallback(url("?error=server_error"), ok)).toBe("/?auth_error=provider");
    expect(await resolveOAuthCallback(url("?next=%2Fsaved"), ok)).toBe("/?auth_error=missing_code");
    expect(await resolveOAuthCallback(url("?code=bad"), async () => ({ error: { message: "invalid grant" } }))).toBe("/?auth_error=exchange");
    expect(
      await resolveOAuthCallback(url("?code=bad"), async () => {
        throw new Error("network");
      }),
    ).toBe("/?auth_error=exchange");
  });
});

describe("protected screens", () => {
  it("sends signed-out visits to /new and /saved to sign in, keeping where they were going", () => {
    expect(protectedRedirect(new URL("http://x/saved"), null)).toBe("/?signin=%2Fsaved");
    expect(protectedRedirect(new URL("http://x/new?draft=2"), null)).toBe("/?signin=%2Fnew%3Fdraft%3D2");
  });

  it("lets signed-in users through, and everyone onto public screens", () => {
    expect(protectedRedirect(new URL("http://x/saved"), "user-1")).toBeNull();
    for (const p of ["/", "/e/3", "/galaxy", "/newsletter", "/savedx"]) expect(protectedRedirect(new URL("http://x" + p), null)).toBeNull();
  });

  it("isProtectedPath matches the screens, not prefixes of other words", () => {
    expect(isProtectedPath("/new")).toBe(true);
    expect(isProtectedPath("/saved/board")).toBe(true);
    expect(isProtectedPath("/news")).toBe(false);
  });
});

describe("app routes", () => {
  it("round-trips every screen", () => {
    for (const r of [{ view: "grid" }, { view: "detail", id: "aZ3k9QmP2x" }, { view: "new" }, { view: "saved" }, { view: "galaxy" }] as const) {
      expect(parseAppPath(pathForRoute(r))).toEqual(r);
    }
  });
  it("rejects unknown paths", () => {
    for (const p of ["/nope", "/e/x", "/e/abc", "/e/has-dash", "/e/3/4", "/saved/x/y"]) expect(parseAppPath(p)).toBeNull();
  });
});

describe("providers", () => {
  it("offers Google only, with the account chooser", () => {
    expect(AUTH_PROVIDERS.map((p) => p.id)).toEqual(["google"]);
    expect(getProvider("google")?.queryParams).toEqual({ prompt: "select_account" });
    expect(getProvider("apple")).toBeUndefined();
  });
});
