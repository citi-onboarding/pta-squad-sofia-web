import { useEffect } from "react";

import { reportError } from "@/shared/lib/report-error";

import { findOrderStatus } from "./order-status";
import type { StatusTone } from "./order-status";

type StatusBadgeProps = {
  status: string;
};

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

export function StatusBadge({ status }: StatusBadgeProps) {
  const known = findOrderStatus(status);

  useReportUnknownStatus(status, known === undefined);

  const tone = known?.tone ?? "neutral";
  const classes = TONE_CLASSES[tone];

  return (
    <span data-tone={tone} className="inline-flex items-center gap-sm">
      <span
        aria-hidden="true"
        className={`size-2 shrink-0 rounded-pill ${classes.dot}`}
      />
      <span className={`text-label ${classes.word}`}>
        {known?.label ?? (status.trim() || "Sem status")}
      </span>
    </span>
  );
}
