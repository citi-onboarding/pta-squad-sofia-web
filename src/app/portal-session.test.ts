import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";

import { ApiError } from "@/shared/lib/api/errors";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { createPortalSession } from "./portal-session";

const API_URL = "http://localhost:3001";
const USER = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Patricia Seller",
  email: "patricia@example.com",
  role: "SELLER",
};
const PATRICIA = { email: USER.email, password: "Fictitious#Pass1" };
const SERGIO = { email: "sergio@example.com", password: "Fictitious#Pass2" };

function issued(token: string) {
  return {
    accessToken: `access-${token}`,
    accessTokenExpiresAt: "2026-12-01T12:15:00.000Z",
    refreshToken: `refresh-${token}`,
    refreshTokenExpiresAt: "2026-12-08T12:00:00.000Z",
    user: USER,
  };
}

function deferred() {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

// The API as the portal sees it: the token of each person names them.
function simulateApi({ me = 200, refresh = 200 } = {}) {
  const calls: string[] = [];
  server.use(
    http.post(`${API_URL}/api/v1/auth/login`, async ({ request }) => {
      calls.push(`login ${request.headers.get("authorization") ?? "-"}`);
      const { email } = (await request.json()) as { email: string };
      return email === "refused@example.com"
        ? HttpResponse.json({ status: 401 }, { status: 401 })
        : HttpResponse.json(issued(email.split("@")[0] ?? ""));
    }),
    http.post(`${API_URL}/api/v1/auth/refresh`, ({ request }) => {
      calls.push(`refresh ${request.headers.get("authorization") ?? "-"}`);
      return refresh === 200
        ? HttpResponse.json({
            ...issued("renewed"),
            accessTokenExpiresAt: "2026-12-01T13:00:00.000Z",
          })
        : HttpResponse.json({ status: refresh }, { status: refresh });
    }),
    http.post(`${API_URL}/api/v1/auth/logout`, ({ request }) => {
      calls.push(`logout ${request.headers.get("authorization") ?? "-"}`);
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${API_URL}/api/v1/auth/me`, ({ request }) => {
      calls.push(`me ${request.headers.get("authorization") ?? "-"}`);
      return me === 200
        ? HttpResponse.json(USER)
        : HttpResponse.json({ status: me }, { status: me });
    }),
    http.get(`${API_URL}/orders`, ({ request }) => {
      calls.push(`orders ${request.headers.get("authorization") ?? "-"}`);
      return HttpResponse.json(["order"]);
    }),
    http.get(`${API_URL}/refused`, () =>
      HttpResponse.json({ status: 401 }, { status: 401 }),
    ),
  );
  return calls;
}

function setUp() {
  let current = new Date("2026-12-01T12:00:00.000Z");
  const queryClient = createQueryClient();
  const portal = createPortalSession({
    baseUrl: API_URL,
    queryClient,
    storage: window.sessionStorage,
    now: () => current,
    digest: undefined,
  });
  return {
    ...portal,
    queryClient,
    expire() {
      current = new Date("2026-12-01T12:15:00.000Z");
    },
    get(path: string) {
      return portal.apiClient.request(path, { schema: z.unknown() });
    },
  };
}

beforeEach(() => {
  window.sessionStorage.clear();
});

describe("portal session", () => {
  it("sends the access token on every call of the API client", async () => {
    const calls = simulateApi();
    const { get, session } = setUp();
    await session.signIn(PATRICIA);

    await get("orders");
    await get("orders");

    expect(calls.slice(1)).toEqual([
      "orders Bearer access-patricia",
      "orders Bearer access-patricia",
    ]);
  });

  it("sends no token without a session", async () => {
    const calls = simulateApi();
    const { get } = setUp();

    await get("orders");

    expect(calls).toEqual(["orders -"]);
  });

  it("renews before the call, through a client without hooks", async () => {
    const calls = simulateApi();
    const { expire, get, session } = setUp();
    await session.signIn(PATRICIA);
    expire();

    await Promise.all([get("orders"), get("orders"), get("orders")]);

    expect(calls.slice(1)).toEqual([
      "refresh -",
      "orders Bearer access-renewed",
      "orders Bearer access-renewed",
      "orders Bearer access-renewed",
    ]);
  });

  it("does not send the call when the renewal is refused", async () => {
    const calls = simulateApi({ refresh: 401 });
    const { expire, get, session } = setUp();
    await session.signIn(PATRICIA);
    expire();

    await expect(get("orders")).rejects.toThrow();

    expect(calls.slice(1)).toEqual(["refresh -"]);
  });

  it("does not check the session when sign-in is refused", async () => {
    const calls = simulateApi();
    const { session } = setUp();
    await session.signIn(PATRICIA);

    await session.signIn({ ...PATRICIA, email: "refused@example.com" });

    expect(calls.filter((call) => !call.startsWith("login"))).toEqual([]);
  });

  it("ends the session when another call is refused and so are the token and the renewal", async () => {
    simulateApi({ me: 401, refresh: 401 });
    const { get, queryClient, session } = setUp();
    await session.signIn(PATRICIA);
    queryClient.setQueryData(["orders"], ["order of Patricia"]);

    await expect(get("refused")).rejects.toBeInstanceOf(ApiError);

    expect(session.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "expired",
    });
    expect(queryClient.getQueryCache().getAll()).toEqual([]);
  });

  it("keeps the session when a refused call used an old token", async () => {
    const calls = simulateApi();
    const { get, session } = setUp();
    await session.signIn(PATRICIA);

    await expect(get("refused")).rejects.toMatchObject({ status: 401 });

    expect(session.getSnapshot()).toMatchObject({ status: "signed-in" });
    expect(calls.slice(1)).toEqual(["me Bearer access-patricia"]);
  });

  it("never gives the answer of the check to the error of the call", async () => {
    simulateApi();
    server.use(
      http.get(`${API_URL}/api/v1/auth/me`, () =>
        HttpResponse.json({ ...USER, role: "OWNER" }),
      ),
    );
    const { get, session } = setUp();
    await session.signIn(PATRICIA);

    const error: unknown = await get("refused").catch(
      (failure: unknown) => failure,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).cause).toBeUndefined();
    expect(JSON.stringify(error)).not.toContain(USER.email);
    expect(JSON.stringify(error)).not.toContain(USER.name);
  });

  // Spec: "Search kept while the session lasts".
  it("erases the remembered customer search on sign-out", async () => {
    simulateApi();
    const { searchMemory, session } = setUp();
    await session.signIn(PATRICIA);
    searchMemory.set("customers", "mara");

    await session.signOut();

    expect(searchMemory.get("customers")).toBe("");
  });

  it("erases the remembered customer search when the session expires", async () => {
    simulateApi({ me: 401, refresh: 401 });
    const { get, searchMemory, session } = setUp();
    await session.signIn(PATRICIA);
    searchMemory.set("customers", "mara");

    await expect(get("refused")).rejects.toBeInstanceOf(ApiError);

    expect(session.getSnapshot()).toMatchObject({ reason: "expired" });
    expect(searchMemory.get("customers")).toBe("");
  });

  it("erases every cached query on sign-out", async () => {
    const calls = simulateApi();
    const { queryClient, session } = setUp();
    await session.signIn(PATRICIA);
    queryClient.setQueryData(["orders"], ["order of Patricia"]);

    await session.signOut();

    expect(queryClient.getQueryCache().getAll()).toEqual([]);
    expect(queryClient.getMutationCache().getAll()).toEqual([]);
    expect(calls.slice(1)).toEqual(["logout -"]);
  });

  it("never shows the previous person's queries, even from calls in progress", async () => {
    simulateApi();
    const { queryClient, session } = setUp();
    await session.signIn(PATRICIA);
    const answer = deferred();
    let reading: Promise<string> | undefined;
    const slow = queryClient
      .fetchQuery({
        queryKey: ["orders"],
        queryFn: () => {
          reading = answer.promise.then(() => "orders of Patricia");
          return reading;
        },
      })
      .catch(() => undefined);

    await session.signOut();
    await session.signIn(SERGIO);
    answer.resolve();
    await Promise.all([slow, reading]);

    expect(queryClient.getQueryData(["orders"])).toBeUndefined();
  });

  it("does not sign the next person out when a late call of the previous one is refused", async () => {
    const calls = simulateApi();
    const answer = deferred();
    const asked = deferred();
    server.use(
      http.get(`${API_URL}/slow`, async () => {
        asked.resolve();
        await answer.promise;
        return HttpResponse.json({ status: 401 }, { status: 401 });
      }),
    );
    const { get, session } = setUp();
    await session.signIn(PATRICIA);
    const late = get("slow").catch(() => undefined);
    await asked.promise;

    await session.signOut();
    await session.signIn(SERGIO);
    answer.resolve();
    await late;

    expect(session.getSnapshot()).toMatchObject({ status: "signed-in" });
    expect(calls).toContain("me Bearer access-sergio");
  });
});
