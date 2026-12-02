import { PageHeader } from "@/shared/ui/page-header";

import { DesignSystemPieces } from "./design-system-pieces";
import { DesignSystemTokens } from "./design-system-tokens";

export function DesignSystemPage() {
  return (
    <main className="mx-auto flex max-w-content-max flex-col gap-2xl px-page-x-mobile py-2xl desktop-sm:px-10 desktop:px-page-x">
      <PageHeader title="Design system" />
      <DesignSystemTokens />
      <DesignSystemPieces />
    </main>
  );
}
