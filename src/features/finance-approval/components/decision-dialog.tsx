import { Dialog } from "@base-ui/react/dialog";
import type { ReactNode } from "react";

import { Button } from "@/shared/ui/button";
import type { ButtonProps } from "@/shared/ui/button";

type DecisionDialogProps = {
  // The visible word of the button in the row.
  triggerLabel: string;
  // The full name of the button, with the customer, for screen readers.
  triggerName: string;
  triggerVariant: ButtonProps["variant"];
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
};

// A white dialog over the navy scrim (DESIGN.md); Base UI keeps the focus
// inside, closes on Esc, and gives the focus back to the button.
export function DecisionDialog({
  triggerLabel,
  triggerName,
  triggerVariant,
  title,
  open,
  onOpenChange,
  children,
}: DecisionDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger
        render={
          <Button
            variant={triggerVariant}
            aria-label={triggerName}
            className="wrap-normal whitespace-nowrap"
          />
        }
      >
        {triggerLabel}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-scrim" />
        <Dialog.Popup className="fixed inset-x-0 top-1/2 z-50 mx-auto flex w-[calc(100%-2rem)] max-w-128 -translate-y-1/2 flex-col gap-md rounded-lg bg-surface p-lg shadow-float">
          <Dialog.Title className="font-display text-title text-primary">
            {title}
          </Dialog.Title>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
