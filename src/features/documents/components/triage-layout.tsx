import type { ReactNode } from "react";

type TriageLayoutProps = {
  preview: ReactNode;
  // S3-02b puts its result block here, from the page in src/app.
  resultSlot?: ReactNode;
};

export function TriageLayout({ preview, resultSlot }: TriageLayoutProps) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-lg tablet:grid-cols-2">
      <section aria-label="Documento enviado" className="min-w-0">
        {preview}
      </section>
      <section
        aria-label="Resultado"
        className="min-w-0 rounded-lg border border-rule bg-surface p-md"
      >
        {resultSlot ?? (
          <p className="text-body text-muted">
            A leitura do documento aparece aqui
          </p>
        )}
      </section>
    </div>
  );
}
