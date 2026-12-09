import { useEffect } from "react";

import { formatCalendarDate } from "@/shared/lib/datetime";
import { reportError } from "@/shared/lib/report-error";
import type { StatusTone } from "@/shared/ui/order-status";
import { StatusBadge } from "@/shared/ui/status-badge";

import type { Contract } from "../types/contract";

// The S3-03 card's colors in the S2-01 status tones.
const SITUATION_TONES: Record<string, StatusTone> = {
  ON_TRACK: "neutral",
  NOTICE_DUE: "attention",
  NOTICE_OVERDUE: "error",
  EXPIRED: "error",
  AUTO_RENEWED: "info",
};

const CODE_PATTERN = /^[A-Z_]{1,40}$/;

const reportedCodes = new Set<string>();

function useReportUnknownCode(code: string, isUnknown: boolean) {
  useEffect(() => {
    if (!isUnknown || reportedCodes.has(code)) {
      return;
    }

    reportedCodes.add(code);
    void reportError(new Error("Unknown contract situation."), {
      code: CODE_PATTERN.test(code) ? code : "invalid",
    });
  }, [code, isUnknown]);
}

type SituationBadgeProps = {
  contract: Pick<Contract, "situation" | "startDate" | "endDate">;
};

// The label is the API's, so it never disagrees with the deadline it computed.
export function SituationBadge({ contract }: SituationBadgeProps) {
  const { situation, startDate, endDate } = contract;
  const tone = Object.hasOwn(SITUATION_TONES, situation.code)
    ? SITUATION_TONES[situation.code]
    : undefined;

  useReportUnknownCode(situation.code, tone === undefined);

  return (
    <span className="flex flex-col gap-xs">
      <StatusBadge
        display={{ label: situation.label, tone: tone ?? "neutral" }}
      />
      {situation.code === "AUTO_RENEWED" ? (
        <span className="text-small text-muted">
          {`Novo período: ${formatCalendarDate(startDate)} a ${formatCalendarDate(endDate)}`}
        </span>
      ) : null}
    </span>
  );
}
