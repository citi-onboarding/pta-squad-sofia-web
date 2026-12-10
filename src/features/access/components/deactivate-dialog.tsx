import { Button } from "@/shared/ui/button";

import type { User } from "../types/user";
import { FormDialog } from "./form-dialog";

type DeactivateDialogProps = {
  user: User;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

// Deactivating ends every open session of the person, so it asks first.
export function DeactivateDialog({
  user,
  pending,
  onConfirm,
  onCancel,
}: DeactivateDialogProps) {
  return (
    <FormDialog
      title={`Desativar ${user.name}?`}
      open
      onOpenChange={(open) => {
        if (!open && !pending) onCancel();
      }}
    >
      <p className="text-body text-muted">
        As sessões abertas desta pessoa serão encerradas e ela não conseguirá
        entrar até ser reativada.
      </p>
      <div className="flex flex-wrap justify-end gap-sm">
        <Button disabled={pending} onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="danger" loading={pending} onClick={onConfirm}>
          Desativar
        </Button>
      </div>
    </FormDialog>
  );
}
