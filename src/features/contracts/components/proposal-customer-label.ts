import type { ProposalDetail } from "../types/contract-proposal";

// The customer's name, its code when the name is missing or blank, or none.
export function proposalCustomerLabel(customer: ProposalDetail["customer"]) {
  if (customer === null) return "Sem cliente";
  return customer.name?.trim() || customer.code;
}
