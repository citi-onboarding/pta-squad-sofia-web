import { useId, useState } from "react";
import type { FormEvent, ReactNode } from "react";

import { formatCalendarDate } from "@/shared/lib/datetime";
import { Button } from "@/shared/ui/button";
import { Section } from "@/shared/ui/section";

import type { MissingField } from "../api/review-failure";
import type {
  InheritedField,
  ProposalDetail,
  ProposalItem,
  SaveItem,
} from "../types/contract-proposal";

import { centsToReais, parseReais } from "./reais";

// The editable fields, in screen order. "api" is the field of the proposal
// item; "save" the key of the save body and of the API's missing fields.
type FieldKey =
  | "number"
  | "amendmentNumber"
  | "startDate"
  | "endDate"
  | "termMonths"
  | "signedAt"
  | "noticeDays"
  | "autoRenewal"
  | "paymentTerms"
  | "minMonthlyVolumeCents";

type FieldSpec = {
  key: FieldKey;
  label: string;
  input: "text" | "date" | "integer" | "choice" | "reais";
  only?: ProposalItem["kind"];
};

const FIELDS: FieldSpec[] = [
  { key: "number", label: "Número do contrato", input: "text" },
  {
    key: "amendmentNumber",
    label: "Número do aditivo",
    input: "integer",
    only: "AMENDMENT",
  },
  { key: "startDate", label: "Início", input: "date", only: "CONTRACT" },
  { key: "endDate", label: "Fim", input: "date" },
  { key: "termMonths", label: "Prazo em meses", input: "integer" },
  { key: "signedAt", label: "Assinado em", input: "date" },
  { key: "noticeDays", label: "Aviso prévio (dias)", input: "integer" },
  { key: "autoRenewal", label: "Renovação automática", input: "choice" },
  { key: "paymentTerms", label: "Condição de pagamento", input: "text" },
  {
    key: "minMonthlyVolumeCents",
    label: "Volume mínimo mensal (R$)",
    input: "reais",
  },
];

const INVALID_REAIS = "Use o formato 1.234,56.";
const REQUIRED = "Obrigatório.";

type Values = Record<FieldKey, string>;

function initialValues(item: ProposalItem): Values {
  const values = {} as Values;
  for (const { key } of FIELDS) {
    const value = item[key].value;
    values[key] =
      value === null
        ? ""
        : key === "minMonthlyVolumeCents"
          ? centsToReais(value as number)
          : String(value);
  }
  return values;
}

function text(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

function integer(value: string) {
  const trimmed = value.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : undefined;
}

// The save body item: only the fields with a value, never a customer.
function toSaveItem(kind: ProposalItem["kind"], values: Values): SaveItem {
  const volume = parseReais(values.minMonthlyVolumeCents);
  const conditions = {
    endDate: text(values.endDate),
    durationMonths: integer(values.termMonths),
    noticeDays: integer(values.noticeDays),
    autoRenewal:
      values.autoRenewal === "" ? undefined : values.autoRenewal === "true",
    paymentTerms: text(values.paymentTerms),
    minMonthlyVolumeCents: volume.kind === "cents" ? volume.cents : undefined,
    signedAt: text(values.signedAt),
  };
  const item =
    kind === "CONTRACT"
      ? {
          kind,
          number: text(values.number),
          startDate: text(values.startDate),
          ...conditions,
        }
      : {
          kind,
          number: text(values.number),
          amendmentNumber: integer(values.amendmentNumber),
          ...conditions,
        };
  return Object.fromEntries(
    Object.entries(item).filter(([, value]) => value !== undefined),
  ) as SaveItem;
}

function itemTitle(item: ProposalItem) {
  const number = item.number.value ?? "sem número";
  return item.kind === "CONTRACT"
    ? `Contrato ${number}`
    : `Aditivo nº ${item.amendmentNumber.value ?? "sem número"} do contrato ${number}`;
}

function hintsOf(item: ProposalItem, key: FieldKey): string[] {
  if (item.inherited.includes(key as InheritedField)) {
    return ["Vem do contrato"];
  }
  const { value, text: written, excerpt } = item[key];
  if (value === null) return ["Não encontrado no documento"];
  return [
    written === null ? null : `No documento: ${written}`,
    excerpt === null ? null : `Trecho: ${excerpt}`,
  ].filter((hint): hint is string => hint !== null);
}

const PAGE_WARNINGS: Partial<Record<string, string>> = {
  TERM_DISAGREES:
    "O fim escrito e o prazo em meses não batem; vale o fim escrito.",
  EXCERPT_NOT_FOUND:
    "Um campo foi deixado em branco porque o trecho não estava no documento.",
};

type ReviewFormProps = {
  proposal: ProposalDetail;
  busy: boolean;
  missing: MissingField[];
  onSave: (items: SaveItem[]) => void;
  // Descartar, beside Salvar.
  secondaryAction: ReactNode;
};

export function ReviewForm({
  proposal,
  busy,
  missing,
  onSave,
  secondaryAction,
}: ReviewFormProps) {
  const [values, setValues] = useState(() => proposal.items.map(initialValues));
  const [invalidVolume, setInvalidVolume] = useState<number[]>([]);

  const warnings = [
    ...new Set(proposal.flags.flatMap(({ code }) => PAGE_WARNINGS[code] ?? [])),
  ];

  function change(index: number, key: FieldKey, value: string) {
    setValues((current) =>
      current.map((item, at) =>
        at === index ? { ...item, [key]: value } : item,
      ),
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = values.flatMap((item, index) =>
      parseReais(item.minMonthlyVolumeCents).kind === "invalid" ? [index] : [],
    );
    setInvalidVolume(invalid);
    if (invalid.length > 0) return;
    onSave(
      proposal.items.map((item, index) =>
        toSaveItem(item.kind, values[index]!),
      ),
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex min-w-0 flex-col gap-lg">
      {proposal.observations.length + warnings.length === 0 ? null : (
        <ul
          aria-label="Observações"
          className="flex flex-col gap-xs rounded-lg bg-accent-tint p-md text-body wrap-anywhere text-primary"
        >
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
          {proposal.observations.map((observation, index) => (
            <li key={index}>{observation.text}</li>
          ))}
        </ul>
      )}
      {proposal.items.map((item, index) => (
        <ItemFields
          key={index}
          item={item}
          values={values[index]!}
          errors={{
            ...Object.fromEntries(
              missing
                .filter((field) => field.item === index)
                .map(({ field }) => [field, REQUIRED]),
            ),
            ...(invalidVolume.includes(index)
              ? { minMonthlyVolumeCents: INVALID_REAIS }
              : {}),
          }}
          onChange={(key, value) => change(index, key, value)}
        />
      ))}
      <div className="flex flex-wrap gap-sm">
        <Button type="submit" variant="primary" disabled={busy}>
          Salvar
        </Button>
        {secondaryAction}
      </div>
    </form>
  );
}

type ItemFieldsProps = {
  item: ProposalItem;
  values: Values;
  errors: Partial<Record<string, string>>;
  onChange: (key: FieldKey, value: string) => void;
};

function ItemFields({ item, values, errors, onChange }: ItemFieldsProps) {
  const { endDate, noticeDeadline } = item.conditions;

  return (
    <Section title={itemTitle(item)}>
      <div className="flex min-w-0 flex-col gap-md rounded-lg border border-rule bg-surface p-md">
        <dl className="grid grid-cols-[auto_1fr] gap-x-md gap-y-xs text-body">
          <dt className="text-muted">Fim da vigência</dt>
          <dd className="text-primary">
            {endDate === null ? "A calcular" : formatCalendarDate(endDate)}
          </dd>
          <dt className="text-muted">Data limite de aviso</dt>
          <dd className="text-primary">
            {noticeDeadline === null
              ? "A calcular"
              : formatCalendarDate(noticeDeadline)}
          </dd>
        </dl>
        <div className="grid min-w-0 grid-cols-1 gap-md desktop:grid-cols-2">
          {FIELDS.filter(
            ({ only }) => only === undefined || only === item.kind,
          ).map((spec) => (
            <ReviewField
              key={spec.key}
              spec={spec}
              value={values[spec.key]}
              hints={hintsOf(item, spec.key)}
              error={errors[spec.key]}
              onChange={(value) => onChange(spec.key, value)}
            />
          ))}
        </div>
      </div>
    </Section>
  );
}

type ReviewFieldProps = {
  spec: FieldSpec;
  value: string;
  hints: string[];
  error: string | undefined;
  onChange: (value: string) => void;
};

const CONTROL =
  "h-12.5 w-full min-w-0 rounded-md border bg-surface px-md text-base text-primary outline-hidden transition duration-quick ease-quick focus:shadow-focus-ring tablet:text-body";

function ReviewField({
  spec,
  value,
  hints,
  error,
  onChange,
}: ReviewFieldProps) {
  const id = useId();
  const hintsId = `${id}-hints`;
  const errorId = `${id}-error`;
  const shared = {
    id,
    value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": [hintsId, error && errorId].filter(Boolean).join(" "),
    className: `${CONTROL} ${error ? "border-status-error-ink" : "border-field-border focus:border-primary"}`,
  } as const;

  return (
    <div className="flex min-w-0 flex-col gap-xs wrap-anywhere">
      <label htmlFor={id} className="text-label text-primary">
        {spec.label}
      </label>
      {spec.input === "choice" ? (
        <select {...shared} onChange={(event) => onChange(event.target.value)}>
          <option value="">Não informado</option>
          <option value="true">Sim</option>
          <option value="false">Não</option>
        </select>
      ) : (
        <input
          {...shared}
          type={
            spec.input === "date"
              ? "date"
              : spec.input === "integer"
                ? "number"
                : "text"
          }
          inputMode={spec.input === "reais" ? "decimal" : undefined}
          min={spec.input === "integer" ? 1 : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      <div id={hintsId} className="flex flex-col text-small text-muted">
        {hints.map((hint) => (
          <p key={hint}>{hint}</p>
        ))}
      </div>
      <div aria-live="polite" className="empty:hidden">
        {error ? (
          <p id={errorId} className="text-small text-status-error-ink">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
