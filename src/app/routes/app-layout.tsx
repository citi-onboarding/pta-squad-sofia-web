import type { ReactNode } from "react";
import { Link, matchPath, Outlet, useLocation } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { useLastSync } from "@/shared/lib/sync-status/use-last-sync";
import { Button } from "@/shared/ui/button";
import { LastSyncBadge } from "@/shared/ui/last-sync-badge";

import { initialOf } from "../initial-of";
import { ROLE_LABELS } from "../role-label";
import {
  accountFor,
  HOME_PATH,
  menuFor,
  moreFor,
  newOrderFor,
  routeAccess,
  tabsFor,
} from "../route-access";
import type { MenuItem, RouteAccess } from "../route-access";
import { useSessionUser } from "../session-user";
import { AccountMenu } from "./account-menu";
import { Logo } from "./logo";
import { MenuIcon } from "./menu-icon";

type AppLayoutProps = {
  apiClient: ApiClient;
  onSignOut: () => void;
  routes?: readonly RouteAccess[];
};

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

// The logo leads home, as is usual on the web (S3-09).
function HomeLink({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={HOME_PATH}
      aria-label="DistriLux: ir para o Início"
      className={`inline-flex min-h-11 items-center rounded-md ${FOCUS} ${className}`}
    >
      {children}
    </Link>
  );
}

export function AppLayout(props: AppLayoutProps) {
  // Until the temporary password is replaced, the API answers no other route:
  // nothing else is offered, and nothing else is read.
  return useSessionUser().mustChangePassword === true ? (
    <PendingChangeLayout onSignOut={props.onSignOut} />
  ) : (
    <FullLayout {...props} />
  );
}

function PendingChangeLayout({ onSignOut }: Pick<AppLayoutProps, "onSignOut">) {
  const user = useSessionUser();
  const name = user.name.trim();

  return (
    <div className="min-h-screen tablet:flex">
      <header className="sticky top-0 z-20 flex min-h-15 items-center gap-sm border-b border-line bg-surface px-page-x-mobile tablet:hidden">
        <Logo on="light" className="h-5.5" />
        <div className="flex-1" />
        <Button onClick={onSignOut}>Sair</Button>
      </header>
      <aside
        aria-label="Barra lateral"
        className="sticky top-0 hidden h-screen w-sidebar shrink-0 flex-col gap-lg border-r border-line bg-surface p-5 pt-7 tablet:flex"
      >
        <Logo on="light" className="h-6.5 self-start px-xs" />
        <div className="mt-auto flex flex-col gap-md border-t border-line pt-md">
          <p className="min-w-0 text-body-strong wrap-anywhere text-primary">
            {name}
          </p>
          <Button onClick={onSignOut}>Sair</Button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}

function FullLayout({
  apiClient,
  onSignOut,
  routes = routeAccess,
}: AppLayoutProps) {
  const user = useSessionUser();
  const { pathname } = useLocation();
  const lastSyncAt = useLastSync(apiClient);

  const name = user.name.trim();
  const role = ROLE_LABELS[user.role];
  const items = menuFor(user.role, routes);
  const newOrder = newOrderFor(user.role, routes);

  const tabItems = tabsFor(user.role, routes);
  const middle = Math.ceil(tabItems.length / 2);
  const tabs = newOrder
    ? [...tabItems.slice(0, middle), newOrder, ...tabItems.slice(middle)]
    : tabItems;
  // Four tabs are (width − 8)/4 px each: "Meus pedidos" fits one line in the
  // tag type from 344 px. Fewer tabs keep the Sprint 2 type.
  // S3-03: five equal tabs wrap "Meus pedidos" and "Novo pedido" from 320 to
  // 416 px, so each tab takes its label's width plus an equal share of the
  // rest, on one line, in the 11 px tab type (6 px between labels at 320 px).
  const tabSize =
    tabs.length >= 5
      ? "flex-auto whitespace-nowrap text-tab-compact"
      : `flex-1 ${tabs.length >= 4 ? "text-tag" : "text-small"}`;

  // A page belongs to the most specific item: the new order is not in "Meus
  // pedidos".
  const currentPath = [
    ...items,
    ...accountFor(user.role, routes),
    ...(newOrder ? [newOrder] : []),
  ]
    .map(({ path }) => path)
    // Every address starts with the home one, so it matches only itself.
    .filter((path) => matchPath({ path, end: path === HOME_PATH }, pathname))
    .sort((a, b) => b.length - a.length)[0];
  const current = ({ path }: MenuItem) =>
    path === currentPath ? "page" : undefined;

  const badge =
    lastSyncAt === undefined ? null : <LastSyncBadge lastSyncAt={lastSyncAt} />;

  // Everything is in the document; the width decides what is shown.
  return (
    <div className="min-h-screen tablet:flex">
      <header className="sticky top-0 z-20 flex min-h-15 items-center gap-sm border-b border-line bg-surface px-page-x-mobile tablet:hidden">
        <HomeLink>
          <Logo on="light" className="h-5.5" />
        </HomeLink>
        <div className="flex-1" />
        <AccountMenu
          name={name}
          role={role}
          items={[
            ...moreFor(user.role, routes),
            ...accountFor(user.role, routes),
          ]}
          onSignOut={onSignOut}
        />
      </header>
      {/* The logo leaves no room for the badge in the strip. */}
      <div className="px-page-x-mobile pt-sm tablet:hidden">{badge}</div>

      <aside
        aria-label="Barra lateral"
        className="sticky top-0 hidden h-screen w-sidebar shrink-0 flex-col gap-lg overflow-y-auto border-r border-line bg-surface p-5 pt-7 tablet:flex"
      >
        <HomeLink className="self-start px-xs">
          <Logo on="light" className="h-6.5" />
        </HomeLink>
        {newOrder ? (
          <Link
            to={newOrder.path}
            aria-current={current(newOrder)}
            className={`inline-flex min-h-11 items-center justify-center gap-sm rounded-pill bg-primary px-5 text-body-strong text-on-primary hover:bg-primary-hover ${FOCUS}`}
          >
            <MenuIcon path={newOrder.path} />
            {newOrder.label}
          </Link>
        ) : null}
        {items.length > 0 ? (
          <nav aria-label="Menu" className="flex flex-col gap-xs">
            {items.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={current(item)}
                className={`flex min-h-10.5 items-center gap-3 rounded-md px-3 text-body text-ink hover:bg-fill-subtle hover:text-primary aria-[current=page]:bg-fill-subtle aria-[current=page]:text-body-strong aria-[current=page]:text-primary ${FOCUS}`}
              >
                <MenuIcon path={item.path} />
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
        <div className="mt-auto flex flex-col gap-md border-t border-line pt-md">
          {badge}
          <div className="flex items-center gap-sm">
            <span
              aria-hidden="true"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-pill bg-primary text-small font-bold text-on-primary"
            >
              {initialOf(name)}
            </span>
            <div className="min-w-0 wrap-anywhere">
              <p className="text-body-strong text-primary">{name}</p>
              <p className="text-small text-muted">{role}</p>
            </div>
          </div>
          {accountFor(user.role, routes).map((item) => (
            <Link
              key={item.path}
              to={item.path}
              aria-current={current(item)}
              className={`flex min-h-10.5 items-center rounded-md px-3 text-body text-ink hover:bg-fill-subtle hover:text-primary aria-[current=page]:bg-fill-subtle aria-[current=page]:text-body-strong aria-[current=page]:text-primary ${FOCUS}`}
            >
              {item.label}
            </Link>
          ))}
          <Button onClick={onSignOut}>Sair</Button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-20 tablet:pb-0">
        <Outlet />
      </div>

      {tabs.length > 0 ? (
        <nav
          aria-label="Abas"
          className="fixed inset-x-0 bottom-0 z-20 flex bg-primary px-xs py-sm tablet:hidden"
        >
          {tabs.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              aria-current={current(item)}
              className={`group flex min-h-11 min-w-0 ${tabSize} flex-col items-center justify-center gap-xs text-center text-on-primary-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-on-primary aria-[current=page]:text-on-primary`}
            >
              <span
                className={
                  item === newOrder
                    ? "rounded-pill bg-surface p-xs text-primary"
                    : "p-xs group-aria-[current=page]:text-accent"
                }
              >
                <MenuIcon path={item.path} />
              </span>
              {item.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
