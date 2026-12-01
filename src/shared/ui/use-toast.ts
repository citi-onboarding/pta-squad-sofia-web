import { createContext, useContext } from "react";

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
