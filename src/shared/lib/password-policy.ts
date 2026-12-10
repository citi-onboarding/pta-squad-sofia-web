// The password policy of the API (RN-26), with its messages. The API checks it
// again: this only tells the person what is missing before the call.
const RULES: { message: string; satisfiedBy: (password: string) => boolean }[] =
  [
    {
      message: "A senha precisa ter pelo menos 10 caracteres.",
      satisfiedBy: (password) => password.length >= 10,
    },
    {
      message: "A senha precisa ter uma letra maiúscula.",
      satisfiedBy: (password) => /[A-Z]/.test(password),
    },
    {
      message: "A senha precisa ter uma letra minúscula.",
      satisfiedBy: (password) => /[a-z]/.test(password),
    },
    {
      message: "A senha precisa ter um número.",
      satisfiedBy: (password) => /\d/.test(password),
    },
    {
      message: "A senha precisa ter um caractere especial.",
      // Not a letter of any language, an accent mark, a number, or a space.
      satisfiedBy: (password) => /[^\p{L}\p{M}\p{N}\s]/u.test(password),
    },
  ];

export type PasswordRule = { message: string; met: boolean };

export function passwordRules(password: string): PasswordRule[] {
  return RULES.map((rule) => ({
    message: rule.message,
    met: rule.satisfiedBy(password),
  }));
}

export function passwordViolations(password: string): string[] {
  return passwordRules(password)
    .filter((rule) => !rule.met)
    .map((rule) => rule.message);
}
