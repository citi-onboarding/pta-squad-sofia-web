import { PdfViewer } from "./pdf-viewer";
import { PhotoViewer } from "./photo-viewer";

type OriginalPreviewProps = {
  file: Blob;
  filename: string;
};

// The type comes from the API, which verified the bytes.
export function OriginalPreview({ file, filename }: OriginalPreviewProps) {
  return (
    <div className="flex min-w-0 flex-col gap-sm">
      <p className="text-body-strong wrap-anywhere text-primary">{filename}</p>
      {file.type === "application/pdf" ? (
        <PdfViewer file={file} filename={filename} />
      ) : (
        <PhotoViewer file={file} filename={filename} />
      )}
    </div>
  );
}
