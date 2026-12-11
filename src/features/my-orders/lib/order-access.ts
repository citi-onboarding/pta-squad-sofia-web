import type { OrderViewer, Seller } from "../types/my-orders";

// S3-15: the manager and finance see every seller's orders.
const SEE_ALL = new Set(["SALES_MANAGER", "FINANCE"]);

export function canSeeAllOrders(viewer: OrderViewer | undefined) {
  return viewer !== undefined && SEE_ALL.has(viewer.role);
}

// Only the owner acts on an order; finance only reads. Without a viewer the
// screen keeps the S2-09 behavior (the API lists only one's own orders).
export function canActOnOrder(viewer: OrderViewer | undefined, seller: Seller) {
  if (viewer === undefined) return true;
  return viewer.role !== "FINANCE" && seller.id === viewer.userId;
}
