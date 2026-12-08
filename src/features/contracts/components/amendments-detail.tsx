import { Drawer } from "@base-ui/react/drawer";
import { useState } from "react";

import { formatCalendarDate } from "@/shared/lib/datetime";

import type { Contract } from "../types/contract";
import { customerLabel } from "./customer-label";

type AmendmentsDetailProps = {
  // The contract whose amendments are open, or null when the panel is closed.
  contract: Contract | null;
  onClose: () => void;
};

const CELL = "border-b border-rule py-sm pr-md text-left align-top last:pr-0";

// The Base UI Drawer is modal: it traps the focus, closes on Escape, and gives
// the focus back to the button that opened it (as the S2-09 order panel).
export function AmendmentsDetail({ contract, onClose }: AmendmentsDetailProps) {
  // While the panel slides out, it keeps showing the contract it had.
  const [shown, setShown] = useState(contract);
  if (contract !== null && contract !== shown) {
    setShown(contract);
  }

  return (
    <Drawer.Root
      open={contract !== null}
      modal
      swipeDirection="right"
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Drawer.Portal>
        {/* Above the portal's top bar and tab bar (z-20). */}
        <Drawer.Backdrop className="fixed inset-0 z-30 bg-scrim" />
        <Drawer.Viewport className="fixed inset-0 z-30 flex justify-end">
          <Drawer.Popup className="flex h-full w-full flex-col gap-lg overflow-y-auto bg-surface px-md py-xl shadow-float tablet:w-144 tablet:px-xl">
            {shown ? <Content contract={shown} /> : null}
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function Content({ contract }: { contract: Contract }) {
  return (
    <>
      <div className="flex items-start justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <Drawer.Title className="text-title-page text-ink">
            Aditivos do{" "}
            {/* The number never breaks at its hyphens; the title breaks before it. */}
            <span className="whitespace-nowrap">{contract.number}</span>
          </Drawer.Title>
          <span className="text-small text-muted">
            {customerLabel(contract)}
          </span>
        </div>
        <Drawer.Close className="rounded-md px-sm py-xs text-label text-primary underline underline-offset-4">
          Fechar
        </Drawer.Close>
      </div>
      <table className="w-full text-body">
        <caption className="sr-only">Aditivos</caption>
        <thead>
          <tr>
            <th scope="col" className={`${CELL} text-eyebrow text-muted`}>
              Nº aditivo
            </th>
            <th scope="col" className={`${CELL} text-eyebrow text-muted`}>
              Assinado em
            </th>
          </tr>
        </thead>
        <tbody>
          {contract.amendments.map((amendment) => (
            <tr key={amendment.number}>
              <td className={`${CELL} text-body-strong text-primary`}>
                {`${String(amendment.number)}º`}
              </td>
              <td className={CELL}>
                {amendment.signedAt === null
                  ? "—"
                  : formatCalendarDate(amendment.signedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
