import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatCents } from "@/shared/lib/money";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Tag } from "@/shared/ui/tag";

import {
  confirmOrderProposal,
  extractOrderAgain,
  isNotFound,
  readOrderFailure,
} from "../api/order-proposal";
import {
  orderProposalQueryKey,
  orderProposalQueryOptions,
  READING_WAIT_LIMIT_MS,
} from "../queries/order-proposal-queries";
import type {
  LineDecision,
  OrderProposal,
  ProposalLine,
} from "../types/order-proposal";

import { OutsidePortfolioNotice } from "./outside-portfolio-notice";

// What the product search of `orders` answers: only the code and the
// quantity; the API takes the price.
export type ChosenProduct = { productCode: string; quantity: number };

export type OrderReviewProps = {
  client: ApiClient;
  documentId: string;
  // The page passes the product search; features do not import each other.
  renderProductChooser: (
    onChoose: (chosen: ChosenProduct) => Promise<unknown>,
  ) => ReactNode;
  onConfirmed: (orderId: string) => void;
  orderHref: (orderId: string) => string;
  pollMs?: number;
};

const READ_FAILED = "Não foi possível ler os itens do pedido.";
const SLOW = "A leitura está demorando. Tente de novo.";

const REVIEW_TEXT: Record<NonNullable<ProposalLine["review"]>, string> = {
  NO_MATCH: "sem correspondência",
  INACTIVE_PRODUCT: "produto inativo",
  DIFFERENT_UNIT: "unidade diferente",
  ROLL_NOT_CLOSED: "não fecha rolo de 100 m",
  QUANTITY_INVALID: "quantidade não lida",
};

const LINE_ALERT_TEXT: Record<ProposalLine["alerts"][number], string> = {
  INACTIVE_PRODUCT: "Produto inativo no ERP.",
  PRICE_DIFFERS:
    "O preço do PDF é diferente do ERP; o pedido usa o preço do ERP",
};

const PROPOSAL_ALERT_TEXT: Record<OrderProposal["alerts"][number], string> = {
  CUSTOMER_NOT_ACTIVE:
    "Cliente bloqueado ou inativo: o pedido não pode ser criado.",
  ABOVE_AVAILABLE_CREDIT: "O total passa do crédito disponível do cliente.",
  OVERDUE_RECEIVABLES: "O cliente tem títulos vencidos.",
  TOO_MANY_ITEMS: "Mais de 50 itens: o pedido aceita até 50.",
};

// How long the review waits for the API to read the order: 2 minutes from
// when it opened or from the last "Tentar de novo". The timer leaves with it.
function useReadingWait() {
  const [start, setStart] = useState(() => Date.now());
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (timedOut) return;
    const timer = setTimeout(
      () => setTimedOut(true),
      Math.max(0, start + READING_WAIT_LIMIT_MS - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [timedOut, start]);

  return {
    timedOut,
    restart() {
      setStart(Date.now());
      setTimedOut(false);
    },
  };
}

// A line starts decided only when the code found nothing to check.
type LineState = LineDecision | { action: "pending" };

function initialState(line: ProposalLine): LineState {
  return line.review === null && !line.sumToConfirm
    ? { action: "keep" }
    : { action: "pending" };
}

// Every text from the API goes in as React text, never as HTML.
export function OrderReview(props: OrderReviewProps) {
  const { client, documentId, pollMs } = props;
  const queryClient = useQueryClient();
  const wait = useReadingWait();
  const proposal = useQuery(
    orderProposalQueryOptions(client, documentId, pollMs, !wait.timedOut),
  );
  const readAgain = useMutation({
    mutationFn: () => extractOrderAgain(client, documentId),
    onSuccess: (answer) => {
      wait.restart();
      queryClient.setQueryData(orderProposalQueryKey(documentId), answer);
    },
  });

  const data = proposal.data;
  if (data?.status === "EXTRACTING" && wait.timedOut) {
    return (
      <Alert
        tone="error"
        title={SLOW}
        actions={
          <Button
            disabled={readAgain.isPending}
            onClick={() => readAgain.mutate()}
          >
            Tentar de novo
          </Button>
        }
      >
        {readAgain.isError ? readOrderFailure(readAgain.error) : null}
      </Alert>
    );
  }
  if (
    (proposal.isError && isNotFound(proposal.error)) ||
    data?.status === "FAILED"
  ) {
    return (
      <Alert
        tone="error"
        title={READ_FAILED}
        actions={
          <Button
            disabled={readAgain.isPending}
            onClick={() => readAgain.mutate()}
          >
            Tentar de novo
          </Button>
        }
      >
        {readAgain.isError ? readOrderFailure(readAgain.error) : null}
      </Alert>
    );
  }
  if (proposal.isError) {
    return (
      <Alert
        tone="error"
        title={readOrderFailure(proposal.error)}
        actions={
          <Button onClick={() => void proposal.refetch()}>
            Tentar de novo
          </Button>
        }
      >
        {null}
      </Alert>
    );
  }
  if (data === undefined || data.status === "EXTRACTING") {
    return <p role="status">Lendo os itens do pedido…</p>;
  }
  if (data.status === "CONFIRMED") {
    return (
      <Alert tone="ok" title="Rascunho criado">
        {data.orderId === null ? null : (
          <Link to={props.orderHref(data.orderId)}>Abrir o pedido</Link>
        )}
      </Alert>
    );
  }
  // A new answer (another reading) starts the decisions again.
  return (
    <ReadyProposal
      key={JSON.stringify(data.lines)}
      {...props}
      proposal={data}
    />
  );
}

function ReadyProposal({
  client,
  documentId,
  renderProductChooser,
  onConfirmed,
  proposal,
}: OrderReviewProps & { proposal: OrderProposal }) {
  const queryClient = useQueryClient();
  const [states, setStates] = useState<LineState[]>(() =>
    proposal.lines.map(initialState),
  );
  const sent = useRef(false);
  const confirm = useMutation({
    mutationFn: (lines: LineDecision[]) =>
      confirmOrderProposal(client, documentId, lines),
    onSuccess(answer) {
      queryClient.setQueryData(orderProposalQueryKey(documentId), answer);
      if (answer.orderId !== null) onConfirmed(answer.orderId);
    },
    onSettled() {
      sent.current = false;
    },
  });

  function decide(index: number, state: LineState) {
    setStates((current) =>
      current.map((old, at) => (at === index ? state : old)),
    );
  }

  const pending = states.filter((state) => state.action === "pending").length;
  // The product search gives no price: once a line is removed or given
  // another product, only the draft knows the total.
  const changed = states.some(
    (state, index) =>
      state.action === "remove" ||
      (state.action === "set" && proposal.lines[index]?.review != null),
  );
  const kept = states.filter((state) => state.action !== "remove").length;
  const customer = proposal.customer;
  const outside = customer?.outsidePortfolio === true;
  const locked =
    pending > 0 ||
    kept === 0 ||
    customer === null ||
    outside ||
    proposal.alerts.includes("CUSTOMER_NOT_ACTIVE");

  function create() {
    if (locked || sent.current) return;
    const decisions = states.filter(
      (state): state is LineDecision => state.action !== "pending",
    );
    sent.current = true;
    confirm.mutate(decisions);
  }

  return (
    <section
      aria-label="Pedido proposto"
      className="flex flex-col gap-md border-t-2 border-primary pt-md"
    >
      {customer === null ? null : customer.outsidePortfolio ? (
        <OutsidePortfolioNotice name={customer.name} />
      ) : (
        <p className="flex flex-wrap items-baseline gap-x-sm">
          <span className="text-title wrap-anywhere text-ink">
            {customer.name}
          </span>
          <span className="text-small text-muted">{customer.code}</span>
        </p>
      )}
      {proposal.alerts.length > 0 && (
        <ul aria-label="Alertas do pedido" className="flex flex-col gap-xs">
          {proposal.alerts.map((alert) => (
            <li key={alert}>
              <Warning>{PROPOSAL_ALERT_TEXT[alert]}</Warning>
            </li>
          ))}
        </ul>
      )}
      {proposal.observations.length > 0 && (
        <Alert tone="info" title="Observação do documento, só para leitura">
          {proposal.observations.map((observation, index) => (
            <p key={index}>{observation.text}</p>
          ))}
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-sm">
        <h2 className="text-body-strong text-ink">Itens lidos</h2>
        {pending > 0 && <Tag>{`${pending} para revisar`}</Tag>}
      </div>
      <ul
        aria-label="Itens lidos"
        className="flex flex-col divide-y divide-line border-y border-line"
      >
        {proposal.lines.map((line, index) => (
          <ProposalLineItem
            key={index}
            line={line}
            state={states[index] ?? { action: "pending" }}
            onDecide={(state) => decide(index, state)}
            renderProductChooser={renderProductChooser}
          />
        ))}
      </ul>
      {changed ? (
        <p className="text-small text-muted">
          O total é calculado com o preço do ERP ao criar o rascunho.
        </p>
      ) : (
        <p className="flex items-baseline justify-between gap-md">
          <span className="text-body-strong text-ink">Total</span>
          <span className="text-title text-ink tabular-nums">
            {formatCents(proposal.totalCents)}
          </span>
        </p>
      )}
      {confirm.isError && (
        <Alert tone="error" title={readOrderFailure(confirm.error)}>
          {null}
        </Alert>
      )}
      <Button
        variant="primary"
        size="large"
        disabled={locked || confirm.isPending}
        onClick={create}
      >
        Criar rascunho e abrir o pedido
      </Button>
      {pending > 0 && (
        <p className="text-sm text-muted">
          {`Revise ${pending} ${pending === 1 ? "linha" : "linhas"} para liberar.`}
        </p>
      )}
    </section>
  );
}

function ProposalLineItem({
  line,
  state,
  onDecide,
  renderProductChooser,
}: {
  line: ProposalLine;
  state: LineState;
  onDecide: (state: LineState) => void;
  renderProductChooser: OrderReviewProps["renderProductChooser"];
}) {
  const product = line.product;
  const unit = product?.unit ?? line.unit ?? "";
  const removed = state.action === "remove";
  const wasPending = line.review !== null || line.sumToConfirm;
  // A line given another product no longer shows the product read.
  const chosen = state.action === "set" && line.review !== null;

  const name = product?.description ?? line.excerpts.join(" · ");

  return (
    <li className="flex flex-col gap-xs pt-md pb-xs">
      <div className="flex flex-wrap items-start justify-between gap-x-md gap-y-xs">
        <div className="flex min-w-0 flex-col gap-xs">
          {product === null || chosen ? null : (
            <span
              className={`text-body-strong wrap-anywhere ${removed ? "text-muted line-through" : "text-ink"}`}
            >
              {product.description}{" "}
              <span className="text-small text-muted">{product.code}</span>
            </span>
          )}
          <span className="text-small wrap-anywhere text-muted">{`No documento: ${line.excerpts.join(" · ")}`}</span>
        </div>
        {product === null || chosen || removed ? null : (
          <span className="text-body text-ink tabular-nums">
            {`${line.quantity ?? "—"} ${unit}`} ·{" "}
            {formatCents(product.priceCents)}
          </span>
        )}
      </div>
      {line.review !== null && <Warning>{REVIEW_TEXT[line.review]}</Warning>}
      {line.alerts.map((alert) => (
        <Warning key={alert}>{LINE_ALERT_TEXT[alert]}</Warning>
      ))}
      {removed ? (
        <Tag>Removida</Tag>
      ) : chosen ? (
        <span className="text-body text-ink">{`Escolhido: ${state.productCode} · ${state.quantity}`}</span>
      ) : state.action !== "pending" && wasPending ? (
        <Tag>Conferido</Tag>
      ) : null}
      <div className="flex flex-wrap items-center gap-sm">
        {state.action === "pending" &&
          line.review === null &&
          line.sumToConfirm &&
          product !== null &&
          line.quantity !== null && (
            <Button
              onClick={() =>
                onDecide({
                  action: "set",
                  productCode: product.code,
                  quantity: line.quantity ?? 0,
                })
              }
            >
              Conferir
            </Button>
          )}
        {state.action === "pending" &&
          line.review !== null &&
          renderProductChooser((chosen) => {
            onDecide({ action: "set", ...chosen });
            return Promise.resolve();
          })}
        {!removed && (
          <button
            type="button"
            aria-label={`Remover ${name}`}
            className="min-h-11 rounded-sm px-xs text-small text-muted underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            onClick={() => onDecide({ action: "remove" })}
          >
            Remover
          </button>
        )}
      </div>
    </li>
  );
}

// A warning from the code or the API: a small attention dot and its text.
function Warning({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-start gap-sm text-small text-status-attention-ink">
      <span
        aria-hidden="true"
        className="mt-1.5 size-2 shrink-0 rounded-pill bg-status-attention-dot"
      />
      <span>{children}</span>
    </span>
  );
}
