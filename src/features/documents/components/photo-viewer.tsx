import { useRef } from "react";

import { useObjectUrl } from "./use-object-url";

type PhotoViewerProps = {
  file: Blob;
  filename: string;
};

export function PhotoViewer({ file, filename }: PhotoViewerProps) {
  const image = useRef<HTMLImageElement>(null);
  useObjectUrl(image, file);

  return (
    <img
      ref={image}
      alt={`Foto enviada: ${filename}`}
      className="h-auto max-h-[70vh] w-full rounded-lg border border-rule bg-surface object-contain"
    />
  );
}
