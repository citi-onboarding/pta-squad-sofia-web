import { useRef } from "react";

import { useObjectUrl } from "./use-object-url";

type PdfViewerProps = {
  file: Blob;
  filename: string;
};

export function PdfViewer({ file, filename }: PdfViewerProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  useObjectUrl(frame, file);

  return (
    <iframe
      ref={frame}
      title={`Prévia de ${filename}`}
      className="aspect-3/4 min-h-96 w-full rounded-lg border border-rule bg-surface"
    />
  );
}
