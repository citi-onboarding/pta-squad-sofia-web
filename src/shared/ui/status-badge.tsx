import { useEffect } from "react";

import { reportError } from "@/shared/lib/report-error";

import { findOrderStatus } from "./order-status";
import type { OrderStatusDisplay, StatusTone } from "./order-status";

type StatusBadgeProps =
  | { status: string; display?: never }
  // Opt-in (S3-03): a status that is not an order's, with its label and tone
  // already chosen. Nothing is looked up or reported.
  | { display: OrderStatusDisplay; status?: never };

const TONE_CLASSES: Record<StatusTone, { dot: string; word: string }> = {
  neutral: { dot: "bg-status-neutral-dot", word: "text-status-neutral-ink" },
  info: { dot: "bg-status-info-dot", word: "text-status-info-ink" },
  ok: { dot: "bg-status-ok-dot", word: "text-status-ok-ink" },
  attention: {
    dot: "bg-status-attention-dot",
    word: "text-status-attention-ink",
  },
  error: { dot: "bg-status-error-dot", word: "text-status-error-ink" },
  closed: { dot: "bg-status-closed-dot", word: "text-status-closed-ink" },
};

const STATUS_CODE_PATTERN = /^[A-Z_]{1,40}$/;

const reportedStatuses = new Set<string>();

function useReportUnknownStatus(status: string, isUnknown: boolean) {
  useEffect(() => {
    if (!isUnknown || reportedStatuses.has(status)) {
      return;
    }

    reportedStatuses.add(status);
    void reportError(new Error("Unknown order status."), {
      status: STATUS_CODE_PATTERN.test(status) ? status : "invalid",
    });
  }, [isUnknown, status]);
}

export function StatusBadge(props: StatusBadgeProps) {
  return props.display ? (
    <Badge {...props.display} />
  ) : (
    <OrderStatusBadge status={props.status} />
  );
}

function OrderStatusBadge({ status }: { status: string }) {
  const known = findOrderStatus(status);

  useReportUnknownStatus(status, known === undefined);

  return (
    <Badge
      tone={known?.tone ?? "neutral"}
      label={known?.label ?? (status.trim() || "Sem status")}
    />
  );
}

function Badge({ label, tone }: OrderStatusDisplay) {
  const classes = TONE_CLASSES[tone];

  return (
    <span data-tone={tone} className="inline-flex items-center gap-sm">
      <span
        aria-hidden="true"
        className={`size-2 shrink-0 rounded-pill ${classes.dot}`}
      />
      <span className={`text-label ${classes.word}`}>{label}</span>
    </span>
  );
}
