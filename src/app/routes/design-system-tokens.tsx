import { Section } from "@/shared/ui/section";

// Tailwind only generates classes written in full.
const COLORS = {
  primary: "bg-primary",
  "primary-hover": "bg-primary-hover",
  accent: "bg-accent",
  "accent-hover": "bg-accent-hover",
  "accent-soft": "bg-accent-soft",
  "accent-tint": "bg-accent-tint",
  ink: "bg-ink",
  muted: "bg-muted",
  background: "bg-background",
  surface: "bg-surface",
  fill: "bg-fill",
  "fill-subtle": "bg-fill-subtle",
  rule: "bg-rule",
  line: "bg-line",
  "field-border": "bg-field-border",
  "on-primary": "bg-on-primary",
  "on-primary-muted": "bg-on-primary-muted",
  "on-primary-subtle": "bg-on-primary-subtle",
  "disabled-ink": "bg-disabled-ink",
  "document-ink": "bg-document-ink",
  scrim: "bg-scrim",
  "status-neutral-dot": "bg-status-neutral-dot",
  "status-neutral-ink": "bg-status-neutral-ink",
  "status-info-dot": "bg-status-info-dot",
  "status-info-ink": "bg-status-info-ink",
  "status-info-soft": "bg-status-info-soft",
  "status-info-alert-ink": "bg-status-info-alert-ink",
  "status-ok-dot": "bg-status-ok-dot",
  "status-ok-ink": "bg-status-ok-ink",
  "status-ok-soft": "bg-status-ok-soft",
  "status-ok-alert-ink": "bg-status-ok-alert-ink",
  "status-attention-dot": "bg-status-attention-dot",
  "status-attention-ink": "bg-status-attention-ink",
  "status-error-dot": "bg-status-error-dot",
  "status-error-ink": "bg-status-error-ink",
  "status-error-soft": "bg-status-error-soft",
  "status-error-alert-ink": "bg-status-error-alert-ink",
  "status-closed-dot": "bg-status-closed-dot",
  "status-closed-ink": "bg-status-closed-ink",
};

const TEXT_STYLES = {
  display: "font-display text-display",
  "display-mobile": "font-display text-display-mobile",
  "title-page": "font-display text-title-page",
  "figure-lg": "text-figure-lg",
  figure: "text-figure",
  title: "font-display text-title",
  body: "text-body",
  "body-strong": "text-body-strong",
  label: "text-label",
  small: "text-small",
  eyebrow: "text-eyebrow",
  search: "text-search",
  tag: "text-tag",
  document: "text-document font-document",
};

const SPACINGS = {
  xs: "pl-xs",
  sm: "pl-sm",
  md: "pl-md",
  lg: "pl-lg",
  xl: "pl-xl",
  "2xl": "pl-2xl",
  "3xl": "pl-3xl",
  "4xl": "pl-4xl",
  gutter: "pl-gutter",
  "page-x": "pl-page-x",
  "page-x-mobile": "pl-page-x-mobile",
  sidebar: "pl-sidebar",
};

const CORNERS = {
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  pill: "rounded-pill",
};

const MOTIONS = {
  press: "duration-press ease-press",
  quick: "duration-quick ease-quick",
  base: "duration-base ease-base",
};

export function DesignSystemTokens() {
  return (
    <>
      <Section title="Cores">
        <ul className="grid grid-cols-2 gap-md tablet:grid-cols-4 desktop:grid-cols-6">
          {Object.entries(COLORS).map(([name, className]) => (
            <li key={name}>
              <div
                aria-hidden="true"
                className={`h-14 rounded-md border border-rule ${className}`}
              />
              <span className="text-small text-muted">{name}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Tipografia">
        <ul className="grid gap-lg">
          {Object.entries(TEXT_STYLES).map(([name, className]) => (
            <li key={name}>
              <span className="text-small text-muted">{name}</span>
              <p className={`text-primary ${className}`}>Pedidos 1.234</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Espaçamentos">
        <ul className="grid gap-sm">
          {Object.entries(SPACINGS).map(([name, className]) => (
            <li key={name}>
              <span className="text-small text-muted">{name}</span>
              <div>
                <span
                  aria-hidden="true"
                  className={`inline-block h-4 bg-accent ${className}`}
                />
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Cantos">
        <ul className="grid grid-cols-2 gap-md tablet:grid-cols-6">
          {Object.entries(CORNERS).map(([name, className]) => (
            <li key={name}>
              <div
                aria-hidden="true"
                className={`h-14 border border-primary bg-surface ${className}`}
              />
              <span className="text-small text-muted">{name}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Movimento">
        <ul className="grid grid-cols-3 gap-md">
          {Object.entries(MOTIONS).map(([name, className]) => (
            <li key={name}>
              <div
                aria-hidden="true"
                data-testid={`motion-${name}`}
                className={`h-14 rounded-md bg-fill transition-colors hover:bg-accent ${className}`}
              />
              <span className="text-small text-muted">{name}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
