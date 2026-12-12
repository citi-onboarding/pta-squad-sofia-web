import type { Page, Route } from "@playwright/test";
import { z } from "zod";

import {
  listedOrderSchema,
  orderDetailSchema,
} from "../../src/features/my-orders/types/my-orders";
import { orderSchema } from "../../src/features/orders/types/order";

import { PEOPLE, USER_IDS } from "./simulated-api";

// The S2-09 list and detail of the orders, scoped by role as the S3-15 API: a
// seller sees only their own (another person's order is a 404); the manager
// and finance see every seller's, filtered by seller and period; the
// administrator gets 403. The portal's own schemas, made strict where they
// cover the whole answer, check each answer. Register it after the S2-06
// simulation, which answers the rest.
type Role = keyof typeof PEOPLE;
type Detail = z.infer<typeof orderDetailSchema> &
  Pick<z.infer<typeof orderSchema>, "contentVersion" | "availableCents"> & {
    customer: { status: string };
  };

const strictSeller = z.strictObject(listedOrderSchema.shape.seller.shape);
const strictListed = z.strictObject({
  ...listedOrderSchema.shape,
  customer: z.strictObject(listedOrderSchema.shape.customer.shape),
  seller: strictSeller,
});
const strictSellers = z.strictObject({ sellers: z.array(strictSeller) });
const strictPage = z.strictObject({
  items: z.array(strictListed),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
});
const PAGE_SIZE = 20;

const MARACATU = {
  code: "C0001",
  legalName: "Construtora Maracatu Ltda",
  status: "ATIVO",
};
const SURUBIM = {
  code: "C0002",
  legalName: "Comercial Surubim Ltda",
  status: "ATIVO",
};
const BOA_VISTA = {
  code: "C0004",
  legalName: "Supermercado Boa Vista Ltda",
  status: "ATIVO",
};
const FREVO = {
  code: "C0003",
  legalName: "Elétrica Frevo Ltda",
  status: "ATIVO",
};

const CABO = {
  productCode: "P0012",
  description: "Cabo flexível 2,5 mm² 750 V",
  unit: "rolo 100 m",
  unitPriceCents: 28_000,
  quantity: 50,
  subtotalCents: 1_400_000,
};

function created(at: string, actorName: string) {
  return { fromStatus: null, toStatus: "DRAFT", at, actorName, reason: null };
}

export const SENT_ID = "0b6c3a52-7f0e-4d8a-9c1e-5a2b3c4d5e61";
export const INVOICED_ID = "2d8e5c74-9b2a-4f0c-8e3a-7c4d5e6f7a83";
export const DRAFT_ID = "1c7d4b63-8a1f-4e9b-8d2f-6b3c4d5e6f72";
export const FERNANDA_ID = "3e9f6d85-ac3b-4a1d-9f4b-8d5e6f7a8b94";
export const SEND_ERROR_ID = "4fa07e96-bd4c-4b2e-8a5c-9e6f7a8b9ca5";
// S3-15: an order of Carlos, a seller who never signs in here (fictional).
export const CARLOS_ORDER_ID = "5ab18fa7-ce5d-4c3f-9b6d-af7a8b9cadb6";
export const CARLOS = {
  id: "00000000-0000-4000-8000-000000000021",
  name: "Carlos Mota",
};
export const PATRICIA = { id: USER_IDS.SELLER, name: PEOPLE.SELLER.name };
export const FERNANDA = {
  id: USER_IDS.SALES_MANAGER,
  name: PEOPLE.SALES_MANAGER.name,
};

const blank = {
  contentVersion: 1,
  availableCents: 2_200_000,
  erpOrderNumber: null,
  erpTotalCents: null,
  erpTotalDifferenceCents: null,
  receivables: [],
};

type Owners = Role | "CARLOS";

function ordersOf(): Record<Owners, Detail[]> {
  const patricia = PEOPLE.SELLER.name;
  const fromPatricia = { seller: PATRICIA };
  return {
    SELLER: [
      {
        ...blank,
        ...fromPatricia,
        id: DRAFT_ID,
        status: "DRAFT",
        customer: SURUBIM,
        items: [],
        totalCents: 0,
        createdAt: "2026-12-01T13:00:00.000Z",
        history: [created("2026-12-01T13:00:00.000Z", patricia)],
      },
      {
        ...blank,
        ...fromPatricia,
        id: SENT_ID,
        status: "SENT_TO_ERP",
        contentVersion: 2,
        customer: MARACATU,
        items: [CABO],
        totalCents: 1_400_000,
        createdAt: "2026-12-01T12:00:00.000Z",
        erpOrderNumber: 70_412,
        history: [
          created("2026-12-01T12:00:00.000Z", patricia),
          {
            fromStatus: "DRAFT",
            toStatus: "SENDING",
            at: "2026-12-01T12:10:00.000Z",
            actorName: patricia,
            reason: null,
          },
          {
            fromStatus: "SENDING",
            toStatus: "SENT_TO_ERP",
            at: "2026-12-01T12:10:05.000Z",
            actorName: patricia,
            reason: "Pedido 70412 recebido pelo ERP",
          },
        ],
      },
      {
        ...blank,
        ...fromPatricia,
        id: INVOICED_ID,
        status: "INVOICED",
        contentVersion: 2,
        customer: MARACATU,
        items: [CABO],
        totalCents: 1_400_000,
        createdAt: "2026-11-28T15:00:00.000Z",
        erpOrderNumber: 70_398,
        erpTotalCents: 1_401_000,
        erpTotalDifferenceCents: 1_000,
        history: [
          created("2026-11-28T15:00:00.000Z", patricia),
          {
            fromStatus: "SENT_TO_ERP",
            toStatus: "INVOICED",
            at: "2026-11-29T11:00:00.000Z",
            actorName: null,
            reason: "Título 905501 emitido pelo ERP",
          },
        ],
        receivables: [
          {
            number: 905_501,
            installment: "1/1",
            amountCents: 1_401_000,
            dueOn: "2026-12-29",
            status: "EM_ABERTO",
          },
        ],
      },
      {
        ...blank,
        ...fromPatricia,
        id: SEND_ERROR_ID,
        status: "SEND_ERROR",
        contentVersion: 2,
        customer: BOA_VISTA,
        items: [CABO],
        totalCents: 1_400_000,
        createdAt: "2026-11-27T13:00:00.000Z",
        history: [created("2026-11-27T13:00:00.000Z", patricia)],
      },
    ],
    SALES_MANAGER: [
      {
        ...blank,
        seller: FERNANDA,
        id: FERNANDA_ID,
        status: "DRAFT",
        customer: FREVO,
        items: [],
        totalCents: 0,
        createdAt: "2026-12-02T12:00:00.000Z",
        history: [
          created("2026-12-02T12:00:00.000Z", PEOPLE.SALES_MANAGER.name),
        ],
      },
    ],
    FINANCE: [],
    ADMIN: [],
    CARLOS: [
      {
        ...blank,
        seller: CARLOS,
        id: CARLOS_ORDER_ID,
        status: "SENT_TO_ERP",
        contentVersion: 2,
        customer: FREVO,
        items: [CABO],
        totalCents: 1_400_000,
        createdAt: "2026-11-20T15:00:00.000Z",
        erpOrderNumber: 70_300,
        history: [created("2026-11-20T15:00:00.000Z", CARLOS.name)],
      },
    ],
  };
}

// The day in Recife (UTC−3, no daylight saving) of an absolute instant.
function recifeDay(at: string) {
  return new Date(Date.parse(at) - 3 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

const SEE_ALL: Role[] = ["SALES_MANAGER", "FINANCE"];

function fold(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export class SimulatedMyOrders {
  readonly orders = ordersOf();
  readonly lists: URLSearchParams[] = [];
  sellerLists = 0;
  private signedIn: Role | null = null;

  constructor(private readonly page: Page) {}

  async start() {
    // Learns who signed in, then lets the session simulation answer.
    await this.page.route(/:3001\/api\/v1\/auth\/login$/, (route) => {
      const { email } = route.request().postDataJSON() as { email: string };
      this.signedIn =
        (Object.keys(PEOPLE) as Role[]).find(
          (role) => PEOPLE[role].email === email,
        ) ?? null;
      return route.fallback();
    });
    await this.page.route(/:3001\/api\/v1\/orders(\/[^/]+)?(\?|$)/, (route) =>
      this.route(route),
    );
    return this;
  }

  private mine() {
    return this.signedIn ? this.orders[this.signedIn] : [];
  }

  private every() {
    return Object.values(this.orders).flat();
  }

  private seesAll() {
    return this.signedIn !== null && SEE_ALL.includes(this.signedIn);
  }

  private route(route: Route) {
    const request = route.request();
    if (request.method() !== "GET") return route.fallback();
    if (this.signedIn === "ADMIN") return forbidden(route);
    const url = new URL(request.url());
    const id = url.pathname.split("/")[4];

    if (id === undefined) return this.list(route, url.searchParams);
    if (id === "sellers") return this.sellers(route);

    const order = (this.seesAll() ? this.every() : this.mine()).find(
      (candidate) => candidate.id === id,
    );
    // Not an order this person may read here: the S2-06 simulation answers it
    // (a draft the editor created there, or a 404 for anything else).
    if (order === undefined) return route.fallback();
    orderDetailSchema.parse(order);
    return route.fulfill({ json: order });
  }

  private sellers(route: Route) {
    if (!this.seesAll()) return forbidden(route);
    this.sellerLists += 1;
    return route.fulfill({
      json: strictSellers.parse({
        sellers: [CARLOS, FERNANDA, PATRICIA].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      }),
    });
  }

  private list(route: Route, params: URLSearchParams) {
    this.lists.push(params);
    const customer = fold(params.get("customer") ?? "");
    const statuses = params.getAll("status");
    const page = Number(params.get("page") ?? "1");
    // The scope is the API's: a seller gets only their own, whatever it asks.
    const all = this.seesAll() && params.get("scope") !== "mine";
    const sellerId = all ? params.get("sellerId") : null;
    const from = all ? params.get("from") : null;
    const to = all ? params.get("to") : null;
    const found = (all ? this.every() : this.mine())
      .filter(
        (order) =>
          (customer === "" ||
            fold(`${order.customer.code} ${order.customer.legalName}`).includes(
              customer,
            )) &&
          (statuses.length === 0 || statuses.includes(order.status)) &&
          (sellerId === null || order.seller.id === sellerId) &&
          (from === null || recifeDay(order.createdAt) >= from) &&
          (to === null || recifeDay(order.createdAt) <= to),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const items = found
      .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
      .map((order) => ({
        id: order.id,
        customer: {
          code: order.customer.code,
          legalName: order.customer.legalName,
        },
        createdAt: order.createdAt,
        totalCents: order.totalCents,
        status: order.status,
        erpOrderNumber: order.erpOrderNumber,
        seller: order.seller,
      }));

    return route.fulfill({
      json: strictPage.parse({
        items,
        page,
        pageSize: PAGE_SIZE,
        total: found.length,
      }),
    });
  }
}

function forbidden(route: Route) {
  return route.fulfill({
    status: 403,
    json: {
      type: "about:blank",
      title: "Forbidden",
      status: 403,
      detail: "Sem acesso.",
    },
  });
}

export async function simulateMyOrders(page: Page) {
  return new SimulatedMyOrders(page).start();
}
