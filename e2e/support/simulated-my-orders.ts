import type { Page, Route } from "@playwright/test";
import { z } from "zod";

import {
  listedOrderSchema,
  orderDetailSchema,
} from "../../src/features/my-orders/types/my-orders";
import { orderSchema } from "../../src/features/orders/types/order";

import { PEOPLE } from "./simulated-api";

// The S2-09 list and detail of one's own orders. Each person sees only their
// own orders, as the API's owner rule; another person's order is a 404. The
// portal's own schemas, made strict where they cover the whole answer, check
// each answer.
type Role = keyof typeof PEOPLE;
type Detail = z.infer<typeof orderDetailSchema> &
  Pick<z.infer<typeof orderSchema>, "contentVersion" | "availableCents"> & {
    customer: { status: string };
  };

const strictListed = z.strictObject({
  ...listedOrderSchema.shape,
  customer: z.strictObject(listedOrderSchema.shape.customer.shape),
});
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

const blank = {
  contentVersion: 1,
  availableCents: 2_200_000,
  erpOrderNumber: null,
  erpTotalCents: null,
  erpTotalDifferenceCents: null,
  receivables: [],
};

function ordersOf(): Record<Role, Detail[]> {
  const patricia = PEOPLE.SELLER.name;
  return {
    SELLER: [
      {
        ...blank,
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
  };
}

function fold(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export class SimulatedMyOrders {
  readonly orders = ordersOf();
  readonly lists: URLSearchParams[] = [];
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

  private route(route: Route) {
    const request = route.request();
    if (request.method() !== "GET") return route.fallback();
    const url = new URL(request.url());
    const id = url.pathname.split("/")[4];

    if (id === undefined) return this.list(route, url.searchParams);

    const order = this.mine().find((candidate) => candidate.id === id);
    if (order === undefined) {
      return route.fulfill({
        status: 404,
        contentType: "application/problem+json",
        body: JSON.stringify({
          type: "about:blank",
          title: "Not Found",
          status: 404,
          detail: "Simulated.",
          code: "order_not_found",
        }),
      });
    }
    orderDetailSchema.parse(order);
    return route.fulfill({ json: order });
  }

  private list(route: Route, params: URLSearchParams) {
    this.lists.push(params);
    const customer = fold(params.get("customer") ?? "");
    const statuses = params.getAll("status");
    const page = Number(params.get("page") ?? "1");
    const found = this.mine().filter(
      (order) =>
        (customer === "" ||
          fold(`${order.customer.code} ${order.customer.legalName}`).includes(
            customer,
          )) &&
        (statuses.length === 0 || statuses.includes(order.status)),
    );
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

export async function simulateMyOrders(page: Page) {
  return new SimulatedMyOrders(page).start();
}
