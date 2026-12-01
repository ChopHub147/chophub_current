const PENDING_ORDER_REVIEW_AGE_MS = 24 * 60 * 60 * 1000;

export type OrderReviewRecord = {
  id: number;
  customer_name: string | null;
  customer_email?: string | null;
  payment_status?: string | null;
  status: string;
  created_at: string;
};

export function getOrderReviewReasons(
  order: OrderReviewRecord,
  now = Date.now()
): string[] {
  const reasons: string[] = [];
  const createdAt = Date.parse(order.created_at);

  if (
    order.status === "cancelled" &&
    order.payment_status?.trim().toLowerCase() !== "paid"
  ) {
    reasons.push("Cancelled unpaid order");
  }

  if (
    order.payment_status?.trim().toLowerCase() === "pending" &&
    order.status !== "cancelled" &&
    order.status !== "delivered" &&
    Number.isFinite(createdAt) &&
    now - createdAt >= PENDING_ORDER_REVIEW_AGE_MS
  ) {
    reasons.push("Unpaid for over 24 hours");
  }

  const customerName = order.customer_name?.trim().toLowerCase() ?? "";
  const customerDetails = `${order.customer_name ?? ""} ${order.customer_email ?? ""}`;
  if (
    customerName === "test" ||
    customerName === "spam" ||
    /\[(?:test|spam)\]/i.test(customerDetails)
  ) {
    reasons.push("Test/spam marker in customer details");
  }

  return reasons;
}

export function canDeleteReviewedOrder(
  order: OrderReviewRecord,
  now = Date.now()
): boolean {
  return (
    order.payment_status?.trim().toLowerCase() !== "paid" &&
    getOrderReviewReasons(order, now).length > 0
  );
}
