import { useRef } from "react";

import { Button } from "@/shared/ui/button";

import { useObjectUrl } from "./use-object-url";

type PdfViewerProps = {
  file: Blob;
  filename: string;
};

// FitH asks the browser's viewer to fit the page to the frame's width, so a
// phone sees the whole page width. On a phone the frame is 448 px tall
// (h-112), 64% of a 700 px screen: the page still shows below it, so a
// finger outside the frame scrolls the page. The full screen button opens
// the same file in a new tab.
export function PdfViewer({ file, filename }: PdfViewerProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const address = useObjectUrl(frame, file, "#view=FitH");

  return (
    <div className="flex min-w-0 flex-col gap-sm">
      <iframe
        ref={frame}
        title={`Prévia de ${filename}`}
        className="h-112 w-full rounded-lg border border-rule bg-surface tablet:aspect-3/4 tablet:h-auto tablet:min-h-96"
      />
      <div>
        <Button
          variant="secondary"
          onClick={() => {
            if (address.current) {
              window.open(address.current, "_blank", "noopener");
            }
          }}
        >
          Abrir PDF em tela cheia
        </Button>
      </div>
    </div>
  );
}
