import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import type { User } from "../types/user";

export const API_URL = "http://localhost:3001";
export const client = createApiClient({ baseUrl: API_URL });

export const ADMIN_ID = "00000000-0000-4000-8000-0000000000a1";
export const SELLER_ID = "00000000-0000-4000-8000-0000000000b2";

export const adminUser: User = {
  id: ADMIN_ID,
  name: "Admin Fictício",
  email: "admin@example.com",
  role: "ADMIN",
  erpSellerCode: null,
  active: true,
  mustChangePassword: false,
};

export const sellerUser: User = {
  id: SELLER_ID,
  name: "Vendedora Fictícia",
  email: "vendedora@example.com",
  role: "SELLER",
  erpSellerCode: "Patrícia Lins",
  active: true,
  mustChangePassword: true,
};

export const erpSellers = [
  {
    name: "Patrícia Lins",
    customerCount: 12,
    user: { id: SELLER_ID, name: "Vendedora Fictícia" },
  },
  { name: "Rui Barbosa", customerCount: 3, user: null },
];

export const auditEvents = [
  {
    id: "00000000-0000-4000-8000-0000000000c1",
    action: "ROLE_CHANGED",
    actor: { id: ADMIN_ID, name: "Admin Fictício" },
    target: { id: SELLER_ID, name: "Vendedora Fictícia" },
    before: { role: "SELLER" },
    after: { role: "FINANCE" },
    changedFields: [],
    createdAt: "2026-12-10T14:30:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-0000000000c2",
    action: "PROFILE_CHANGED",
    actor: { id: ADMIN_ID, name: null },
    target: { id: SELLER_ID, name: "Vendedora Fictícia" },
    before: null,
    after: null,
    changedFields: ["email", "erpSellerCode"],
    createdAt: "2026-12-10T13:00:00.000Z",
  },
];

export type Seen = { url?: URL; body?: unknown };

// Simulates one route and records what it received.
export function simulate(
  method: "get" | "post" | "patch",
  path: string,
  body: JsonBodyType,
  status = 200,
) {
  const seen: Seen = {};
  server.use(
    http[method](`${API_URL}/${path}`, async ({ request }) => {
      seen.url = new URL(request.url);
      const text = await request.text();
      seen.body = text ? (JSON.parse(text) as unknown) : undefined;
      return HttpResponse.json(body, { status });
    }),
  );
  return seen;
}
