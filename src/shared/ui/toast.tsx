import { Toast } from "@base-ui/react/toast";
import { useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";

import { ToastContext } from "./use-toast";

type ToastProviderProps = {
  children: ReactNode;
};

type Kind = "success" | "failure";

type Message = Toast.Root.ToastObject<{ kind: Kind }>;

const SUCCESS_DURATION_MS = 2_600;
const NO_TIME_LIMIT = 0;

const KIND_STYLES = {
  success: {
    position: "items-center p-md",
    card: "max-w-110 border border-status-ok-dot bg-status-ok-soft text-primary",
    icon: "text-status-ok-ink",
    close: "focus-visible:outline-primary",
    path: "M20 6 9 17l-5-5",
  },
  failure: {
    position: "items-end p-lg",
    card: "max-w-130 bg-primary text-on-primary",
    icon: "text-accent",
    close: "focus-visible:outline-on-primary",
    path: "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01",
  },
} as const;

function useCloseOnEsc(
  openId: string | undefined,
  close: (id: string) => void,
) {
  // The key press that closed a message stays used until the key is released.
  const isHeld = useRef(false);

  useEffect(() => {
    function closeWithEsc(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.isComposing) {
        return;
      }

      if (isHeld.current && event.repeat) {
        event.preventDefault();
        return;
      }

      isHeld.current = openId !== undefined;

      if (openId !== undefined) {
        event.preventDefault();
        close(openId);
      }
    }

    function release() {
      isHeld.current = false;
    }

    window.addEventListener("keydown", closeWithEsc, { capture: true });
    window.addEventListener("keyup", release, { capture: true });
    window.addEventListener("blur", release);

    return () => {
      window.removeEventListener("keydown", closeWithEsc, { capture: true });
      window.removeEventListener("keyup", release, { capture: true });
      window.removeEventListener("blur", release);
    };
  }, [openId, close]);
}

function MessageIcon({ kind }: { kind: Kind }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-5 shrink-0 ${KIND_STYLES[kind].icon}`}
    >
      <path d={KIND_STYLES[kind].path} />
    </svg>
  );
}

function ToastMessage({ message }: { message: Message }) {
  // Base UI keeps a closed message for some frames. Its root stays empty, so that
  // only one message is seen.
  if (message.transitionStatus === "ending") {
    return <Toast.Root toast={message} hidden />;
  }

  const kind = message.data?.kind ?? "failure";
  const styles = KIND_STYLES[kind];

  return (
    <div
      role={kind === "failure" ? "alert" : undefined}
      className={`absolute inset-0 flex justify-center ${styles.position}`}
    >
      <Toast.Root
        toast={message}
        swipeDirection={[]}
        className="pointer-events-auto max-h-full overflow-y-auto rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Toast.Content
          className={`flex items-center gap-md rounded-xl py-sm pr-sm pl-lg ${styles.card}`}
        >
          <MessageIcon kind={kind} />
          <Toast.Title
            render={<p />}
            className="min-w-0 text-body-strong wrap-anywhere"
          />
          <Toast.Close
            aria-label="Fechar mensagem"
            aria-hidden={false}
            className={`sticky top-sm flex size-11 shrink-0 items-center justify-center self-start rounded-pill focus-visible:outline-2 focus-visible:outline-offset-2 ${styles.close}`}
          >
            <span aria-hidden="true">×</span>
          </Toast.Close>
        </Toast.Content>
      </Toast.Root>
    </div>
  );
}

function ToastMessages({ children }: ToastProviderProps) {
  const { toasts, add, close } = Toast.useToastManager<{ kind: Kind }>();
  const open = toasts.find((toast) => toast.transitionStatus !== "ending");

  useCloseOnEsc(open?.id, close);

  const api = useMemo(() => {
    function show(kind: Kind, text: string) {
      if (text.trim() === "") {
        return;
      }

      close();
      add({
        title: text,
        data: { kind },
        timeout: kind === "success" ? SUCCESS_DURATION_MS : NO_TIME_LIMIT,
      });
    }

    return {
      showSuccess: (text: string) => show("success", text),
      showFailure: (text: string) => show("failure", text),
    };
  }, [add, close]);

  return (
    <ToastContext value={api}>
      {children}
      <Toast.Portal>
        <Toast.Viewport
          aria-label="Mensagens"
          className="pointer-events-none fixed inset-0 z-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          {toasts.map((toast) => (
            <ToastMessage key={toast.id} message={toast} />
          ))}
        </Toast.Viewport>
      </Toast.Portal>
    </ToastContext>
  );
}

export function ToastProvider({ children }: ToastProviderProps) {
  return (
    <Toast.Provider limit={1}>
      <ToastMessages>{children}</ToastMessages>
    </Toast.Provider>
  );
}
