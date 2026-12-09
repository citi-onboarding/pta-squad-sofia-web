import { createContext, useContext } from "react";

export const TOAST_DURATION_MS = 2_600;

export type ToastApi = {
  showSuccess: (text: string) => void;
  showFailure: (text: string) => void;
};

export const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const toast = useContext(ToastContext);

  if (toast === null) {
    throw new Error("useToast must be used inside ToastProvider.");
  }

  return toast;
}
