// Replaces ApiContractError on answers that can hold tokens: it has no body,
// issues, or cause, so it is safe to report.
export class AuthContractError extends Error {
  constructor() {
    super("The authentication response did not match its contract.");
    this.name = "AuthContractError";
  }
}
