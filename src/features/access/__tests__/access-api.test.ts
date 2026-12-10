import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

import { listAuditEvents } from "../api/audit-events";
import { listErpSellers } from "../api/erp-sellers";
import { problemMessage } from "@/shared/lib/api/problem-message";
import {
  createUser,
  listUsers,
  setTemporaryPassword,
  updateUser,
} from "../api/users";
import {
  adminUser,
  auditEvents,
  client,
  erpSellers,
  SELLER_ID,
  sellerUser,
  simulate,
} from "./access-fixtures";

// Spec: access — "User administration screen", "Temporary password" and
// "User audit screen": the answers are validated where they enter the portal.
describe("listUsers", () => {
  it("asks GET /api/v1/users and returns the accounts in the API order", async () => {
    const seen = simulate("get", "api/v1/users", {
      users: [adminUser, sellerUser],
    });

    await expect(listUsers(client)).resolves.toEqual([adminUser, sellerUser]);
    expect(seen.url?.pathname).toBe("/api/v1/users");
  });

  it("rejects an account with a role the portal does not know", async () => {
    simulate("get", "api/v1/users", {
      users: [{ ...adminUser, role: "OWNER" }],
    });

    await expect(listUsers(client)).rejects.toBeInstanceOf(ApiContractError);
  });
});

describe("createUser", () => {
  it("posts the body of the form and returns the account created", async () => {
    const seen = simulate("post", "api/v1/users", sellerUser, 201);
    const body = {
      name: "Vendedora Fictícia",
      email: "vendedora@example.com",
      role: "SELLER" as const,
      erpSellerCode: "Patrícia Lins",
      password: "Temporaria-2026",
    };

    await expect(createUser(client, body)).resolves.toEqual(sellerUser);
    expect(seen.body).toEqual(body);
  });
});

describe("updateUser", () => {
  it("patches only the given keys of the account and returns it", async () => {
    const seen = simulate("patch", `api/v1/users/${SELLER_ID}`, sellerUser);

    await expect(
      updateUser(client, SELLER_ID, { role: "FINANCE", erpSellerCode: null }),
    ).resolves.toEqual(sellerUser);
    expect(seen.body).toEqual({ role: "FINANCE", erpSellerCode: null });
  });

  it("sends the active flag alone to deactivate", async () => {
    const seen = simulate("patch", `api/v1/users/${SELLER_ID}`, sellerUser);

    await updateUser(client, SELLER_ID, { active: false });

    expect(seen.body).toEqual({ active: false });
  });
});

describe("setTemporaryPassword", () => {
  it("posts the password to the account and returns it marked to change", async () => {
    const seen = simulate(
      "post",
      `api/v1/users/${SELLER_ID}/temporary-password`,
      sellerUser,
    );

    await expect(
      setTemporaryPassword(client, SELLER_ID, "Temporaria-2026"),
    ).resolves.toMatchObject({ mustChangePassword: true });
    expect(seen.body).toEqual({ password: "Temporaria-2026" });
  });
});

describe("listErpSellers", () => {
  it("asks GET /api/v1/admin/erp-sellers and keeps the customer count and the account in use", async () => {
    const seen = simulate("get", "api/v1/admin/erp-sellers", {
      sellers: erpSellers,
    });

    await expect(listErpSellers(client)).resolves.toEqual(erpSellers);
    expect(seen.url?.pathname).toBe("/api/v1/admin/erp-sellers");
  });
});

describe("listAuditEvents", () => {
  it("asks GET /api/v1/admin/audit-events and keeps the API order, newest first", async () => {
    const seen = simulate("get", "api/v1/admin/audit-events", {
      events: auditEvents,
    });

    await expect(listAuditEvents(client)).resolves.toEqual(auditEvents);
    expect(seen.url?.pathname).toBe("/api/v1/admin/audit-events");
  });

  it("rejects an action the portal does not know instead of showing it wrong", async () => {
    simulate("get", "api/v1/admin/audit-events", {
      events: [{ ...auditEvents[0], action: "USER_DELETED" }],
    });

    await expect(listAuditEvents(client)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});

describe("problemMessage", () => {
  it("reads the detail of the API problem", async () => {
    simulate(
      "post",
      "api/v1/users",
      { status: 409, title: "Conflict", detail: "E-mail já usado." },
      409,
    );
    const error = await createUser(client, {
      name: "A",
      email: "a@example.com",
      role: "FINANCE",
      password: "Temporaria-2026",
    }).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ApiError);
    expect(problemMessage(error, "Falhou.")).toBe("E-mail já usado.");
  });

  it("falls back to the given sentence when there is no detail or no API error", () => {
    expect(problemMessage(new Error("boom"), "Falhou.")).toBe("Falhou.");
    expect(
      problemMessage(
        new ApiError("x", { status: 500, url: "u", body: "text" }),
        "Falhou.",
      ),
    ).toBe("Falhou.");
  });
});

// The API's validation problem keeps its generic English `detail` and lists the
// sentences for the administrator in `errors`.
describe("problemMessage — validation errors", () => {
  it("joins the messages of the errors instead of the generic detail", () => {
    const error = new ApiError("x", {
      status: 400,
      url: "u",
      body: {
        title: "Validation Error",
        detail: "The request did not satisfy the expected contract.",
        errors: [
          { path: "password", message: "A senha precisa ter um número." },
          {
            path: "password",
            message: "A senha precisa ter um caractere especial.",
          },
        ],
      },
    });

    expect(problemMessage(error, "Falhou.")).toBe(
      "A senha precisa ter um número. A senha precisa ter um caractere especial.",
    );
  });
});

describe("problemMessage — only what the administrator may read", () => {
  it.each([500, 502, 403, 404])(
    "ignores the detail of a %s and gives the fallback",
    (status) => {
      const error = new ApiError("x", {
        status,
        url: "u",
        body: { detail: "TypeError: cannot read properties of undefined" },
      });

      expect(problemMessage(error, "Falhou.")).toBe("Falhou.");
    },
  );
});

describe("problemMessage — sentence for a conflict", () => {
  const conflict = new ApiError("x", {
    status: 409,
    url: "u",
    body: {
      detail: "A user with this email or ERP seller code already exists.",
    },
  });

  it("gives the sentence written for a 409 instead of the API text, when there is one", () => {
    expect(problemMessage(conflict, "Falhou.", "Já existe.")).toBe(
      "Já existe.",
    );
  });

  it("keeps the API text of a 409 when no sentence was given", () => {
    expect(problemMessage(conflict, "Falhou.")).toBe(
      "A user with this email or ERP seller code already exists.",
    );
  });

  it("keeps the sentences of a 400 even when a conflict sentence is given", () => {
    const refused = new ApiError("x", {
      status: 400,
      url: "u",
      body: { detail: "Nome obrigatório." },
    });

    expect(problemMessage(refused, "Falhou.", "Já existe.")).toBe(
      "Nome obrigatório.",
    );
  });
});
