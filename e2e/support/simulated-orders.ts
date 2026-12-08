import { randomUUID } from "node:crypto";

import type { Page, Route } from "@playwright/test";
import { z } from "zod";

import {
  orderSchema,
  productSchema,
} from "../../src/features/orders/types/order";
import type { Order } from "../../src/features/orders/types/order";

import { BLOCKED_SUMMARY_PATH } from "./simulated-api";

// The S2-06 orders and products API, kept in memory for one page. The portal's
// own schemas, made strict, check each answer, as in simulated-api.ts.
const strictOrder = z.strictObject(orderSchema.shape);
const strictSearch = z.strictObject({
  items: z.array(z.strictObject(productSchema.shape)),
});

type Product = z.infer<typeof productSchema> & { active: boolean };

// Fictitious catalog. Cables of 750 V are sold in 100 m rolls (RN-06).
export const PRODUCTS: Product[] = [
  ["P0012", "Cabo flexível 2,5 mm² 750 V", "rolo 100 m", 28_990],
  ["P0013", "Cabo flexível 4 mm² 750 V", "rolo 100 m", 45_900],
  ["P0014", "Cabo flexível 6 mm² 750 V", "rolo 100 m", 68_500],
  ["P0021", "Cabo PP 3 x 2,5 mm²", "m", 1_190],
  ["P0031", "Disjuntor bipolar 32 A", "un", 4_590],
  ["P0032", "Disjuntor monopolar 20 A", "un", 1_890],
  ["P0041", "Tomada 2P+T 10 A", "un", 1_250],
  ["P0042", "Interruptor simples", "un", 990],
  ["P0051", "Eletroduto corrugado 25 mm", "rolo 50 m", 6_490],
  ["P0061", "Caixa de passagem 4 x 2", "un", 320],
  ["P0071", "Fita isolante 20 m", "un", 890],
  ["P0081", "Quadro de distribuição 12 disjuntores", "un", 15_900],
  ["P0099", "Cabo flexível 10 mm² 750 V", "rolo 100 m", 99_000],
].map(([code, description, unit, listPriceCents], index) => ({
  code: String(code),
  description: String(description),
  unit: String(unit),
  listPriceCents: Number(listPriceCents),
  // The last one is inactive: the search never shows it.
  active: index < 12,
}));

const CUSTOMERS: Record<string, { legalName: string; status: string }> = {
  C0001: { legalName: "Construtora Maracatu Ltda", status: "ATIVO" },
  C0002: { legalName: "Comercial Surubim Ltda", status: "BLOQUEADO" },
};
const AVAILABLE_CENTS = 2_200_000;
const MAX_ITEMS = 50;
const MAX_QUANTITY = 9999;

function fold(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function problem(route: Route, status: number, code: string) {
  return route.fulfill({
    status,
    contentType: "application/problem+json",
    body: JSON.stringify({
      type: "about:blank",
      title: "Problem",
      status,
      detail: "Simulated.",
      code,
    }),
  });
}

// What the next send answers (S2-07). Each send takes the first one in the
// queue; with none left, the ERP accepts the order.
export type SendOutcome =
  "sent" | "price-changed" | "credit-blocked" | "send-error";

export class SimulatedOrders {
  readonly orders = new Map<string, Order>();
  readonly sendOutcomes: SendOutcome[] = [];
  readonly sends: string[] = [];
  readonly productSearches: string[] = [];
  creations = 0;

  constructor(private readonly page: Page) {}

  async start() {
    await this.page.route(/:3001\/api\/v1\/products\?/, (route) =>
      this.search(route),
    );
    await this.page.route(/:3001\/api\/v1\/orders(\/|$|\?)/, (route) =>
      this.orderRoute(route),
    );
    return this;
  }

  // An order as another tab or task left it.
  seed(order: Omit<Order, "id"> & { id?: string }) {
    const id = order.id ?? randomUUID();
    this.orders.set(id, { ...order, id });
    return id;
  }

  // Another tab changed the order: a new version the screen does not have.
  changeElsewhere(id: string, quantity: number) {
    const order = this.orders.get(id);
    const [first, ...rest] = order?.items ?? [];
    if (order === undefined || first === undefined) return;
    this.orders.set(
      id,
      this.recount({
        ...order,
        contentVersion: order.contentVersion + 1,
        items: [{ ...first, quantity }, ...rest],
      }),
    );
  }

  private search(route: Route) {
    const q = new URL(route.request().url()).searchParams.get("q") ?? "";
    this.productSearches.push(q);
    const items = PRODUCTS.filter(
      (product) =>
        product.active &&
        (fold(product.code).includes(fold(q)) ||
          fold(product.description).includes(fold(q))),
    )
      .slice(0, 20)
      .map(({ code, description, unit, listPriceCents }) => ({
        code,
        description,
        unit,
        listPriceCents,
      }));
    return route.fulfill({ json: strictSearch.parse({ items }) });
  }

  private recount(order: Order): Order {
    const items = order.items.map((item) => ({
      ...item,
      subtotalCents: item.unitPriceCents * item.quantity,
    }));
    return {
      ...order,
      items,
      totalCents: items.reduce((sum, item) => sum + item.subtotalCents, 0),
    };
  }

  private answer(route: Route, order: Order) {
    return route.fulfill({ json: strictOrder.parse(order) });
  }

  // POST /orders/:id/submit, /retry and /edit, as the S2-07 API answers them.
  private send(route: Route, order: Order, action: string) {
    this.sends.push(action);
    const result = (
      status: string,
      extra: Record<string, unknown> = {},
    ): Record<string, unknown> => ({
      orderId: order.id,
      status,
      erpOrderNumber: null,
      erpTotalCents: null,
      credit: null,
      reason: null,
      message: null,
      ...extra,
    });
    if (action === "edit") {
      this.orders.set(order.id, { ...order, status: "DRAFT" });
      return route.fulfill({ json: result("DRAFT") });
    }

    const outcome = this.sendOutcomes.shift() ?? "sent";
    if (outcome === "price-changed") {
      const [first] = order.items;
      return route
        .fulfill({
          status: 409,
          contentType: "application/problem+json",
          body: JSON.stringify({
            code: "PRICE_CHANGED",
            contentVersion: order.contentVersion + 1,
            totalCents: order.totalCents + 1_000,
            items: [
              {
                productCode: first?.productCode ?? "P0012",
                oldUnitPriceCents: first?.unitPriceCents ?? 0,
                newUnitPriceCents: (first?.unitPriceCents ?? 0) + 1_000,
              },
            ],
          }),
        })
        .then(() => {
          this.orders.set(order.id, {
            ...order,
            contentVersion: order.contentVersion + 1,
          });
        });
    }
    if (outcome === "credit-blocked") {
      this.orders.set(order.id, { ...order, status: "CREDIT_BLOCKED" });
      return route.fulfill({
        json: result("CREDIT_BLOCKED", {
          credit: {
            availableCreditCents: order.availableCents,
            totalCents: order.totalCents,
            excessCents: Math.max(order.totalCents - order.availableCents, 1),
          },
        }),
      });
    }
    if (outcome === "send-error") {
      this.orders.set(order.id, { ...order, status: "SEND_ERROR" });
      return route.fulfill({
        json: result("SEND_ERROR", { message: "O ERP não respondeu." }),
      });
    }
    this.orders.set(order.id, { ...order, status: "SENT_TO_ERP" });
    return route.fulfill({
      json: result("SENT_TO_ERP", {
        erpOrderNumber: 4821,
        erpTotalCents: order.totalCents,
      }),
    });
  }

  private async orderRoute(route: Route) {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === BLOCKED_SUMMARY_PATH) {
      return route.fallback();
    }
    const [, , , , id, part, productCode] = url.pathname.split("/");
    const method = request.method();

    if (id === undefined) {
      if (method !== "POST") return route.fallback();
      const { customerCode } = request.postDataJSON() as {
        customerCode: string;
      };
      const customer = CUSTOMERS[customerCode];
      if (customer === undefined)
        return problem(route, 404, "customer_not_found");
      if (customer.status !== "ATIVO")
        return problem(route, 422, "customer_not_active");
      this.creations += 1;
      const order: Order = {
        id: randomUUID(),
        status: "DRAFT",
        contentVersion: 1,
        customer: { code: customerCode, ...customer },
        items: [],
        totalCents: 0,
        availableCents: AVAILABLE_CENTS,
      };
      this.orders.set(order.id, order);
      return this.answer(route, order);
    }

    const order = this.orders.get(id);
    if (order === undefined) return problem(route, 404, "order_not_found");
    if (method === "GET" && part === undefined)
      return this.answer(route, order);

    if (part === "cancel" && method === "POST") {
      if (order.status !== "DRAFT") return problem(route, 409, "not_draft");
      const cancelled = { ...order, status: "CANCELLED" };
      this.orders.set(id, cancelled);
      return this.answer(route, cancelled);
    }

    if (method === "POST" && ["submit", "retry", "edit"].includes(part ?? "")) {
      return this.send(route, order, part ?? "");
    }

    if (part !== "items") return route.fallback();
    const body = (method === "DELETE" ? {} : request.postDataJSON()) as {
      productCode?: string;
      quantity?: number;
      expectedVersion?: number;
    };
    const expectedVersion =
      method === "DELETE"
        ? Number(url.searchParams.get("expectedVersion"))
        : body.expectedVersion;
    if (order.status !== "DRAFT") return problem(route, 409, "not_draft");
    if (expectedVersion !== order.contentVersion)
      return problem(route, 409, "version_conflict");

    let items = order.items;
    if (method === "POST") {
      const product = PRODUCTS.find(
        (candidate) => candidate.code === body.productCode && candidate.active,
      );
      if (product === undefined)
        return problem(route, 422, "product_unavailable");
      const line = items.find((item) => item.productCode === product.code);
      const quantity = (line?.quantity ?? 0) + (body.quantity ?? 0);
      if (quantity > MAX_QUANTITY) return problem(route, 422, "quantity_limit");
      if (line === undefined && items.length >= MAX_ITEMS)
        return problem(route, 422, "items_limit");
      items = line
        ? items.map((item) =>
            item.productCode === product.code ? { ...item, quantity } : item,
          )
        : [
            ...items,
            {
              productCode: product.code,
              description: product.description,
              unit: product.unit,
              unitPriceCents: product.listPriceCents,
              quantity,
              subtotalCents: 0,
            },
          ];
    } else {
      const decoded = decodeURIComponent(productCode ?? "");
      if (!items.some((item) => item.productCode === decoded))
        return problem(route, 404, "item_not_found");
      items =
        method === "DELETE"
          ? items.filter((item) => item.productCode !== decoded)
          : items.map((item) =>
              item.productCode === decoded
                ? { ...item, quantity: body.quantity ?? item.quantity }
                : item,
            );
    }
    const next = this.recount({
      ...order,
      items,
      contentVersion: order.contentVersion + 1,
    });
    this.orders.set(id, next);
    return this.answer(route, next);
  }
}

export async function simulateOrders(page: Page) {
  return new SimulatedOrders(page).start();
}
