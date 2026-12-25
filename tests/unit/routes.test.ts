// The OAuth callback route, the sign-out route and proxy.ts, with Supabase mocked.
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const exchangeCodeForSession = vi.fn();
const signOut = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ auth: { exchangeCodeForSession, signOut } })),
}));

let proxyUser: string | null = null;
vi.mock("@/lib/supabase/proxy", async () => {
  const { NextResponse } = await import("next/server");
  return {
    updateSession: vi.fn(async (request: NextRequest) => {
      const response = NextResponse.next({ request });
      response.cookies.set("sb-test-auth-token", "refreshed");
      return { response, userId: proxyUser };
    }),
  };
});

const { GET: callback } = await import("@/app/auth/callback/route");
const { POST: signout } = await import("@/app/auth/signout/route");
const { proxy } = await import("@/proxy");

beforeEach(() => {
  exchangeCodeForSession.mockReset();
  signOut.mockReset();
  proxyUser = null;
});

describe("/auth/callback", () => {
  it("exchanges the code and redirects to the next path on this origin", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    const res = await callback(new NextRequest("http://localhost:3000/auth/callback?code=abc&next=%2F%3Fonb%3D1"));
    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://localhost:3000/?onb=1");
  });

  it("never redirects off-site", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    const res = await callback(new NextRequest("http://localhost:3000/auth/callback?code=abc&next=https%3A%2F%2Fevil.example%2F"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/");
  });

  it("returns home with an error flag when the exchange fails or Google reports a problem", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: { message: "bad code" } });
    let res = await callback(new NextRequest("http://localhost:3000/auth/callback?code=bad&next=%2Fsaved"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/?auth_error=exchange");
    res = await callback(new NextRequest("http://localhost:3000/auth/callback?error=access_denied"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/?auth_error=cancelled");
  });
});

describe("/auth/signout", () => {
  it("signs out on the server", async () => {
    const res = await signout();
    expect(signOut).toHaveBeenCalled();
    expect(res.status).toBe(204);
  });
});

describe("proxy", () => {
  it("redirects signed-out requests for account-only screens, keeping refreshed cookies", async () => {
    const res = await proxy(new NextRequest("http://localhost:3000/saved"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/?signin=%2Fsaved");
    expect(res.cookies.get("sb-test-auth-token")?.value).toBe("refreshed");
  });

  it("lets signed-in users through", async () => {
    proxyUser = "user-1";
    const res = await proxy(new NextRequest("http://localhost:3000/new"));
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("lets everyone browse public screens", async () => {
    for (const p of ["/", "/e/2", "/galaxy"]) {
      const res = await proxy(new NextRequest("http://localhost:3000" + p));
      expect(res.headers.get("location")).toBeNull();
    }
  });
});
