import type { Contract } from "../types/contract";

// The customer's name, or its code when the API has no name or a blank one.
export function customerLabel({ customerName, customerCode }: Contract) {
  return customerName?.trim() || customerCode;
}
