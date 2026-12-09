import { parseAbsolute } from "@/shared/lib/datetime";

type LastSyncBadgeProps = {
  lastSyncAt: string | null;
};

const NO_INFORMATION = "Atualizado em: sem informação";

const recifeDateTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function badgeText(lastSyncAt: string | null) {
  if (lastSyncAt === null) {
    return NO_INFORMATION;
  }

  try {
    return `Atualizado em ${recifeDateTime.format(parseAbsolute(lastSyncAt))}`;
  } catch {
    return NO_INFORMATION;
  }
}

export function LastSyncBadge({ lastSyncAt }: LastSyncBadgeProps) {
  return <span className="text-small text-muted">{badgeText(lastSyncAt)}</span>;
}
