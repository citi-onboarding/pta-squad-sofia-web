import { Popover } from "@base-ui/react/popover";
import { useState } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/button";

import { initialOf } from "../initial-of";
import type { MenuItem } from "../route-access";

type AccountMenuProps = {
  name: string;
  role: string;
  // Menu items outside the phone tab bar.
  items?: readonly MenuItem[];
  onSignOut: () => void;
};

export function AccountMenu({
  name,
  role,
  items = [],
  onSignOut,
}: AccountMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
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
            {items.length > 0 ? (
              <nav aria-label="Mais" className="flex flex-col gap-xs">
                {items.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center rounded-md px-sm text-body text-primary hover:bg-fill-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            ) : null}
            <Button variant="danger" onClick={onSignOut}>
              Sair
            </Button>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
