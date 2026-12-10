import { describe, expect, it } from "vitest";

import { passwordRules, passwordViolations } from "./password-policy";

// Spec: access — "Change password for every role" (policy rules) and
// "Temporary password" (password outside the policy). The rules and messages
// are the API's (RN-26).
describe("passwordRules", () => {
  it("lists the five rules in the order of the API, all unmet for an empty password", () => {
    expect(passwordRules("")).toEqual([
      { message: "A senha precisa ter pelo menos 10 caracteres.", met: false },
      { message: "A senha precisa ter uma letra maiúscula.", met: false },
      { message: "A senha precisa ter uma letra minúscula.", met: false },
      { message: "A senha precisa ter um número.", met: false },
      { message: "A senha precisa ter um caractere especial.", met: false },
    ]);
  });

  it("marks each rule met by a password that follows the policy", () => {
    expect(passwordRules("Troca-Senha-2026").every((rule) => rule.met)).toBe(
      true,
    );
  });

  it("does not take an accent mark or a space for a special character", () => {
    const special = (password: string) => passwordRules(password)[4]!.met;

    expect(special("Açaí Doce 1234")).toBe(false);
    expect(special("Acai-Doce-1234")).toBe(true);
  });

  it("counts a rule only once its condition holds", () => {
    expect(passwordRules("abcdefghi")[0]!.met).toBe(false);
    expect(passwordRules("abcdefghij")[0]!.met).toBe(true);
  });
});

describe("passwordViolations", () => {
  it("returns the messages of the unmet rules and nothing for a valid password", () => {
    expect(passwordViolations("Troca-Senha-2026")).toEqual([]);
    expect(passwordViolations("curta")).toEqual([
      "A senha precisa ter pelo menos 10 caracteres.",
      "A senha precisa ter uma letra maiúscula.",
      "A senha precisa ter um número.",
      "A senha precisa ter um caractere especial.",
    ]);
  });
});
