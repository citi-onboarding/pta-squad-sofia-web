import { useEffect, useState } from "react";

import { READING_WAIT_LIMIT_MS } from "@/features/contracts/queries/contract-proposals-queries";

// How long the review page waits for the API to read a PDF: 2 minutes from
// when the page opened or from the last "Tentar de novo" (restart). It only
// matters while the proposal is being read. The timer leaves with the page.
export function useReadingWait() {
  const [start, setStart] = useState(() => Date.now());
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (timedOut) return;
    const timer = setTimeout(
      () => setTimedOut(true),
      Math.max(0, start + READING_WAIT_LIMIT_MS - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [timedOut, start]);

  return {
    timedOut,
    restart() {
      setStart(Date.now());
      setTimedOut(false);
    },
  };
}
