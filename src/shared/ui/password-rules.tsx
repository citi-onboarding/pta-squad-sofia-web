import type { PasswordRule } from "@/shared/lib/password-policy";

type PasswordRulesProps = {
  rules: readonly PasswordRule[];
};

// The rules of the password policy, each marked as met or not. The words are
// there for screen readers; the color only helps the eyes.
export function PasswordRules({ rules }: PasswordRulesProps) {
  return (
    <ul aria-label="Regras da senha" className="flex flex-col gap-xs">
      {rules.map((rule) => (
        <li
          key={rule.message}
          className={`text-small ${rule.met ? "text-status-ok-ink" : "text-muted"}`}
        >
          {rule.message}
          <span className="sr-only">
            {rule.met ? " atendida" : " não atendida"}
          </span>
        </li>
      ))}
    </ul>
  );
}
