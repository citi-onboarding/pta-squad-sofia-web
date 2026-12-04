import { useEffect, useState } from "react";

import logoOnDark from "../assets/logo-on-dark.png";

// Kept apart from the session: it only says the opening already ran in this tab.
export const OPENING_SEEN_KEY = "distrilux.opening-seen";
const DURATION_MS = 2500;
// These keys would act on the sign-in form behind; they only end the opening.
const SKIP_KEYS = new Set(["Enter", " ", "Escape", "Tab"]);

function shouldOpen() {
  const reduced = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  return !reduced && sessionStorage.getItem(OPENING_SEEN_KEY) === null;
}

// The DistriLux logo assembles over navy before the sign-in page (DESIGN.md,
// Motion). The form is already on the page behind it, with the focus in the
// email field, so screen readers and the keyboard never wait for it.
export function OpeningSplash() {
  const [open, setOpen] = useState(shouldOpen);

  useEffect(() => {
    if (!open) return;
    sessionStorage.setItem(OPENING_SEEN_KEY, "1");
    const close = () => setOpen(false);
    const onKeyDown = (event: KeyboardEvent) => {
      if (SKIP_KEYS.has(event.key)) event.preventDefault();
      close();
    };
    const timer = window.setTimeout(close, DURATION_MS);
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown, { capture: true });
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      data-testid="opening-splash"
      onClick={() => setOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary"
    >
      {/* The parts of the client's own logo, cut from the same image. */}
      <div
        data-testid="opening-logo"
        aria-hidden="true"
        className="opening-logo relative w-72 tablet:w-96"
      >
        <span className="opening-bolt bg-accent" />
        <img src={logoOnDark} alt="" className="opening-part opening-base" />
        <img src={logoOnDark} alt="" className="opening-part opening-mark" />
        <img src={logoOnDark} alt="" className="opening-part opening-name" />
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="absolute right-lg bottom-lg rounded-full px-md py-sm text-body text-on-primary-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-primary"
      >
        Pular
      </button>
    </div>
  );
}
