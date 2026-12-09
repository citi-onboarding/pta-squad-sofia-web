import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

// The original is shown through a blob: address, never by its API URL:
// an iframe or image request would not carry the session. The address is
// written on the element and released when the file changes or it leaves.
// The fragment, such as a PDF viewing option, goes only on the element; the
// address returned is the bare one, to open the same file elsewhere.
export function useObjectUrl(
  element: RefObject<HTMLIFrameElement | HTMLImageElement | null>,
  file: Blob,
  fragment = "",
): RefObject<string | null> {
  const address = useRef<string | null>(null);

  useLayoutEffect(() => {
    const target = element.current;
    if (!target) return;
    const url = URL.createObjectURL(file);
    address.current = url;
    target.setAttribute("src", `${url}${fragment}`);
    return () => {
      address.current = null;
      target.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [element, file, fragment]);

  return address;
}
