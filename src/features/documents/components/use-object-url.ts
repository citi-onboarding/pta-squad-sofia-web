import { useLayoutEffect } from "react";
import type { RefObject } from "react";

// The original is shown through a blob: address, never by its API URL:
// an iframe or image request would not carry the session. The address is
// written on the element and released when the file changes or it leaves.
export function useObjectUrl(
  element: RefObject<HTMLIFrameElement | HTMLImageElement | null>,
  file: Blob,
) {
  useLayoutEffect(() => {
    const target = element.current;
    if (!target) return;
    const url = URL.createObjectURL(file);
    target.setAttribute("src", url);
    return () => {
      target.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [element, file]);
}
