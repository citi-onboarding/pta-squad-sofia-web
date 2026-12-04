import { Popover } from "@base-ui/react/popover";

import { Button } from "@/shared/ui/button";

import { initialOf } from "../initial-of";

type AccountMenuProps = {
  name: string;
  role: string;
  onSignOut: () => void;
};

export function AccountMenu({ name, role, onSignOut }: AccountMenuProps) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={`Conta de ${name}`}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-pill bg-primary text-body-strong text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {initialOf(name)}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          align="end"
          sideOffset={8}
          className="z-30 max-w-[calc(100vw-40px)]"
        >
          <Popover.Popup className="flex flex-col gap-md rounded-xl bg-surface p-md shadow-float">
            <div className="min-w-40 wrap-anywhere">
              <Popover.Title className="text-body-strong text-primary">
                {name}
              </Popover.Title>
              <p className="text-small text-muted">{role}</p>
            </div>
            <Button variant="danger" onClick={onSignOut}>
              Sair
            </Button>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
