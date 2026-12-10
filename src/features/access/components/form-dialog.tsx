import { Dialog } from "@base-ui/react/dialog";
import type { ReactNode } from "react";

type FormDialogProps = {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
};

// A white dialog over the navy scrim (DESIGN.md); Base UI keeps the focus
// inside and closes on Esc.
export function FormDialog({
  title,
  open,
  onOpenChange,
  children,
}: FormDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-scrim" />
        <Dialog.Popup className="fixed inset-x-0 top-1/2 z-50 mx-auto flex max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-128 -translate-y-1/2 flex-col gap-md overflow-y-auto rounded-lg bg-surface p-lg shadow-float">
          <Dialog.Title className="font-display text-title text-primary">
            {title}
          </Dialog.Title>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
