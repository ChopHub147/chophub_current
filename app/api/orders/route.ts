import { NextResponse } from "next/server";
import { supabaseAdminRequest } from "@/lib/supabase-admin";
import { cookies } from "next/headers";
import { adminCookieName, agentCookieName, isValidAdminSession } from "@/lib/admin-auth";
import { getAuthenticatedAgent } from "@/lib/agent-auth";
import { customerCookieName, readCustomerSession } from "@/lib/customer-auth";
import { randomUUID } from "node:crypto";
import { CheckoutError, verifyCheckoutQuote, priceCheckoutItems } from "@/lib/checkout";
import { canDeleteReviewedOrder, getOrderReviewReasons, type OrderReviewRecord } from "@/lib/order-review";
import { confirmOrderPayment, updateOrderWithAudit } from "@/lib/order-status-audit";

type OrderRequest = {
  customerName?: unknown;
  customerEmail?: unknown;
  customerPhone?: unknown;
  deliveryAddress?: unknown;
  deliveryArea?: unknown;
  deliveryLatitude?: unknown;
  deliveryLongitude?: unknown;
  deliveryLocationConfirmed?: unknown;
  expectedTotal?: unknown;
  quoteToken?: unknown;
  paymentMethod?: unknown;
  items?: unknown;
};

const orderStatuses = [
  "new",
  "vendor_confirmation",
  "vendors_confirmed",
  "rider_assigned",
  "pickup_in_progress",
  "items_collected",
  "out_for_delivery",
  "delivered",
  "exception",
  "cancelled",
] as const;

type OrderStatus = (typeof orderStatuses)[number];

export async function POST(request: Request) {
  let body: OrderRequest;

  try {
    body = (await request.json()) as OrderRequest;
  } catch {
    return NextResponse.json(
      { error: "A valid JSON order is required" },
      { status: 400 }
    );
  }

  try {
    const requiredText = [body.customerName, body.customerPhone, body.deliveryAddress, body.deliveryArea];
    if (requiredText.some((value) => typeof value !== "string" || !value.trim())) {
      return NextResponse.json({ error: "Complete your name, phone number and delivery address." }, { status: 400 });
    }
    if (body.paymentMethod !== "paystack" && body.paymentMethod !== "bank_transfer") {
      return NextResponse.json({ error: "Choose Paystack or bank transfer through WhatsApp." }, { status: 400 });
    }
    if (body.paymentMethod === "paystack" && (typeof body.customerEmail !== "string" || !/^\S+@\S+\.\S+$/.test(body.customerEmail.trim()))) {
      return NextResponse.json({ error: "Enter a valid email address for your Paystack receipt." }, { status: 400 });
    }
    if (typeof body.expectedTotal !== "number" || !Number.isFinite(body.expectedTotal) || body.expectedTotal < 0) {
      return NextResponse.json({ error: "Review the delivery quote before submitting your order." }, { status: 400 });
    }
    const { items, foodSubtotal } = await priceCheckoutItems(body.items);
    const customerSession = readCustomerSession((await cookies()).get(customerCookieName)?.value);
    const quote = verifyCheckoutQuote(body.quoteToken, (body.deliveryAddress as string).trim(), (body.deliveryArea as string).trim(), items);
    if (quote.locationSource === "address" && body.deliveryLocationConfirmed !== true) return NextResponse.json({ error: "Confirm the matched delivery location before submitting the order." }, { status: 400 });
    const totalAmount = quote.totalAmount;
    if (Math.round(body.expectedTotal * 100) !== Math.round(totalAmount * 100) || Math.round(foodSubtotal * 100) !== Math.round(quote.foodSubtotal * 100)) return NextResponse.json({ error: "Your cart total changed. Recalculate delivery charges before continuing." }, { status: 409 });
    const customerQuote = {
      routeDistanceKm: quote.routeDistanceKm,
      isEvening: quote.isEvening,
      deliveryLatitude: quote.deliveryLatitude,
      deliveryLongitude: quote.deliveryLongitude,
      locationSource: quote.locationSource,
      ...(quote.resolvedDeliveryLocation ? { resolvedDeliveryLocation: quote.resolvedDeliveryLocation } : {}),
      fees: quote.fees,
      foodSubtotal: quote.foodSubtotal,
      totalAmount: quote.totalAmount,
    };

    const paymentReference = `CH-${Date.now()}-${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
    const [order] = await supabaseAdminRequest<Array<{ id: number }>>("orders", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        customer_id: customerSession?.id ?? null,
        customer_name: (body.customerName as string).trim(),
        customer_email: typeof body.customerEmail === "string" && body.customerEmail.trim() ? body.customerEmail.trim() : null,
        customer_phone: (body.customerPhone as string).trim(),
        delivery_address: (body.deliveryAddress as string).trim(),
        delivery_area: (body.deliveryArea as string).trim(),
        customer_latitude: quote.deliveryLatitude,
        customer_longitude: quote.deliveryLongitude,
        subtotal: foodSubtotal,
        food_subtotal: foodSubtotal,
        delivery_distance_km: quote.routeDistanceKm,
        delivery_fee: quote.fees.deliveryFee,
        extra_pickup_fee: quote.fees.extraPickupFee,
        evening_driver_fee: quote.fees.eveningDriverFee,
        total_amount: totalAmount,
        payment_method: body.paymentMethod,
        payment_status: "pending",
        payment_reference: paymentReference,
        pickup_vendors: quote.pickupVendors,
        status: "new",
        delivery_status: "pending",
      }),
    });

    try {
      await supabaseAdminRequest("order_items", {
        method: "POST",
        body: JSON.stringify(items.map((item) => ({ order_id: order.id, product_id: item.id, vendor_id: item.vendorId ?? null, product_name: item.name, meal_name: item.name, price: item.price, unit_price: item.price, quantity: item.quantity }))),
      });
    } catch (error) {
      await supabaseAdminRequest(`orders?id=eq.${order.id}`, { method: "DELETE" }).catch(() => undefined);
      throw error;
    }

    if (body.paymentMethod === "paystack") {
      const secretKey = process.env.PAYSTACK_SECRET_KEY;
      if (!secretKey) {
        await supabaseAdminRequest(`orders?id=eq.${order.id}`, { method: "PATCH", body: JSON.stringify({ payment_status: "failed" }) });
        return NextResponse.json({ error: "Paystack is not configured yet." }, { status: 503 });
      }
      const paystackResponse = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ email: (body.customerEmail as string).trim(), amount: Math.round(totalAmount * 100), currency: "NGN", reference: paymentReference, callback_url: new URL("/checkout/complete", request.url).toString(), metadata: { order_id: order.id, cancel_action: new URL("/cooked-food#cart", request.url).toString() } }),
        cache: "no-store",
      });
      const paymentResult = await paystackResponse.json().catch(() => ({})) as { status?: boolean; message?: string; data?: { authorization_url?: string; reference?: string } };
      if (!paystackResponse.ok || !paymentResult.status || !paymentResult.data?.authorization_url || paymentResult.data.reference !== paymentReference) {
        await supabaseAdminRequest(`orders?id=eq.${order.id}`, { method: "PATCH", body: JSON.stringify({ payment_status: "failed" }) });
        return NextResponse.json({ error: paymentResult.message || "Paystack could not start this payment. Please try again." }, { status: 502 });
      }
      return NextResponse.json({ orderId: order.id, paymentReference, authorizationUrl: paymentResult.data.authorization_url, foodSubtotal, totalAmount, quote: customerQuote }, { status: 201 });
    }

    return NextResponse.json({ orderId: order.id, paymentReference, foodSubtotal, totalAmount, quote: customerQuote }, { status: 201 });
  } catch (error) {
    if (error instanceof CheckoutError) return NextResponse.json({ error: error.message, ...error.details }, { status: error.status });
    console.error("Order save failed", error);

    return NextResponse.json(
      { error: "The order could not be saved" },
      { status: 500 }
    );
  }
}

export async function GET() {
  const cookieStore = await cookies();
  const adminSession = cookieStore.get(adminCookieName)?.value;
  const agentSession = cookieStore.get(agentCookieName)?.value;
  const agent = await getAuthenticatedAgent(agentSession);
  const isAgent = Boolean(agent);
  const isAdmin = !isAgent && isValidAdminSession(adminSession);

  if (!isAdmin && !isAgent) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders =
    await supabaseAdminRequest<Array<Record<string, unknown>>>(
      "orders?select=*&order=created_at.desc"
    );
  const visibleOrders = isAgent
    ? orders.filter((order) => !order.assigned_agent_id || Number(order.assigned_agent_id) === agent?.id)
    : orders;

  try {
    const events =
      await supabaseAdminRequest<Array<Record<string, unknown>>>(
        "order_events?select=*&order=created_at.desc,id.desc"
      );

    if (isAgent) {
      const items = await supabaseAdminRequest<Array<Record<string, unknown>>>(
        "order_items?select=id,order_id,product_name,quantity&order=order_id.asc"
      );
      return NextResponse.json(visibleOrders.map((order) => ({
        id: order.id,
        customer_name: order.customer_name,
        customer_phone: order.customer_phone,
        delivery_address: order.delivery_address,
        delivery_area: order.delivery_area,
        pickup_vendors: order.pickup_vendors,
        status: order.status,
        rider_id: order.rider_id,
        rider_name: order.rider_name,
        rider_phone: order.rider_phone,
        assigned_agent_id: order.assigned_agent_id,
        assigned_agent_name: order.assigned_agent_name,
        attention_reason: order.attention_reason,
        payment_status: order.payment_status,
        created_at: order.created_at,
        items: items.filter((item) => item.order_id === order.id),
        events: events.filter((event) => event.order_id === order.id),
      })));
    }

    return NextResponse.json(
      visibleOrders.map((order) => ({
        ...order,
        events: events.filter((event) => event.order_id === order.id),
      }))
    );
  } catch {
    if (isAgent) {
      return NextResponse.json(visibleOrders.map((order) => ({
        id: order.id,
        customer_name: order.customer_name,
        customer_phone: order.customer_phone,
        delivery_address: order.delivery_address,
        delivery_area: order.delivery_area,
        pickup_vendors: order.pickup_vendors,
        status: order.status,
        rider_id: order.rider_id,
        rider_name: order.rider_name,
        rider_phone: order.rider_phone,
        assigned_agent_id: order.assigned_agent_id,
        assigned_agent_name: order.assigned_agent_name,
        attention_reason: order.attention_reason,
        payment_status: order.payment_status,
        created_at: order.created_at,
        items: [],
        events: [],
      })));
    }
    return NextResponse.json(orders);
  }
}

export async function PATCH(request: Request) {
  const cookieStore = await cookies();
  const adminSession = cookieStore.get(adminCookieName)?.value;
  const agentSession = cookieStore.get(agentCookieName)?.value;
  const agent = await getAuthenticatedAgent(agentSession);
  const isAgent = Boolean(agent);
  const isAdmin = !isAgent && isValidAdminSession(adminSession);

  if (!isAdmin && !isAgent) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    id?: unknown;
    status?: unknown;
    riderId?: unknown;
    riderName?: unknown;
    riderPhone?: unknown;
    attentionReason?: unknown;
    eventType?: unknown;
    note?: unknown;
    reason?: unknown;
    paymentStatus?: unknown;
    receivedAmount?: unknown;
    assignedAgentId?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "A valid JSON order update is required." }, { status: 400 });
  }

  const id = typeof body.id === "number" && Number.isSafeInteger(body.id) && body.id > 0 ? body.id : null;

  if (isAgent) {
    const allowedKeys = new Set(["id", "status", "riderId", "eventType", "note", "reason"]);
    if (
      Object.keys(body).some((key) => !allowedKeys.has(key)) ||
      (body.status !== undefined && (typeof body.status !== "string" || !orderStatuses.includes(body.status as OrderStatus))) ||
      (body.riderId !== undefined && body.riderId !== null && typeof body.riderId !== "number") ||
      (body.eventType !== undefined && (typeof body.eventType !== "string" || body.eventType.length > 80)) ||
      (body.note !== undefined && (typeof body.note !== "string" || body.note.length > 500)) ||
      (body.reason !== undefined && (typeof body.reason !== "string" || body.reason.length > 500))
    ) {
      return NextResponse.json({ error: "Staff can only update dispatch status and rider assignment." }, { status: 403 });
    }
  }

  const status =
    typeof body.status === "string"
      ? (body.status as OrderStatus)
      : null;
  const hasRiderId = Object.prototype.hasOwnProperty.call(body, "riderId");
  const hasAssignedAgentId = Object.prototype.hasOwnProperty.call(body, "assignedAgentId");
  const assignedAgentId = body.assignedAgentId === null
    ? null
    : typeof body.assignedAgentId === "number" &&
        Number.isSafeInteger(body.assignedAgentId) &&
        body.assignedAgentId > 0
      ? body.assignedAgentId
      : undefined;

  if (
    id === null ||
    (status !== null && !orderStatuses.includes(status)) ||
    (hasRiderId && body.riderId !== null &&
      (typeof body.riderId !== "number" || !Number.isSafeInteger(body.riderId) || body.riderId < 1)) ||
    (hasAssignedAgentId && (!isAdmin || assignedAgentId === undefined))
  ) {
    return NextResponse.json(
      { error: "A valid order id and operation are required" },
      { status: 400 }
    );
  }

  const needsFulfilmentPermission = hasRiderId || (status !== null && !["new", "cancelled", "exception"].includes(status));
  const [currentOrder] = await supabaseAdminRequest<Array<{
    id: number;
    status: OrderStatus;
    total_amount: number;
    payment_method: string | null;
    payment_status: string | null;
    rider_id: number | null;
    rider_name: string | null;
    rider_phone: string | null;
    assigned_agent_id: number | null;
    assigned_agent_name: string | null;
  }>>(`orders?id=eq.${id}&select=id,status,total_amount,payment_method,payment_status,rider_id,rider_name,rider_phone,assigned_agent_id,assigned_agent_name`);
  if (!currentOrder) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (isAgent && currentOrder.assigned_agent_id && currentOrder.assigned_agent_id !== agent?.id) {
    return NextResponse.json({ error: `This order is being handled by ${currentOrder.assigned_agent_name || "another agent"}.` }, { status: 409 });
  }
  if (needsFulfilmentPermission && currentOrder.payment_status && currentOrder.payment_status !== "paid") {
    return NextResponse.json({ error: "Confirm payment before starting vendor or rider fulfilment." }, { status: 409 });
  }
  if (body.paymentStatus !== undefined && body.paymentStatus !== "paid") {
    return NextResponse.json({ error: "The only manual payment action is confirming a received bank transfer." }, { status: 400 });
  }
  if (body.receivedAmount !== undefined && body.paymentStatus !== "paid") {
    return NextResponse.json({ error: "Received amount is accepted only when confirming the bank transfer." }, { status: 400 });
  }
  if (body.paymentStatus === "paid" && (currentOrder.payment_method !== "bank_transfer" || currentOrder.payment_status !== "pending")) {
    return NextResponse.json({ error: "Only a pending bank transfer can be confirmed manually." }, { status: 409 });
  }
  if (body.paymentStatus === "paid") {
    if (typeof body.receivedAmount !== "number" || !Number.isFinite(body.receivedAmount) || body.receivedAmount <= 0) {
      return NextResponse.json({ error: "Enter the amount actually received from the customer." }, { status: 400 });
    }
    if (Math.round(body.receivedAmount * 100) !== Math.round(Number(currentOrder.total_amount) * 100)) {
      return NextResponse.json({ error: "The received amount must match the full order total before confirming payment." }, { status: 409 });
    }
    try {
      const result = await confirmOrderPayment({
        orderId: id,
        expectedStatus: currentOrder.status,
        amountReceived: body.receivedAmount,
        actor: { type: "admin", id: null, name: "Admin" },
        note: typeof body.note === "string" && body.note.trim()
          ? body.note.trim()
          : "ChopHub manually confirmed the full bank transfer.",
      });
      return NextResponse.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown payment confirmation failure";
      console.error("Could not confirm bank transfer", error);
      if (message.includes("Order not found")) return NextResponse.json({ error: "Order not found" }, { status: 404 });
      if (message.includes("Order changed") || message.includes("Only a pending") || message.includes("match the full order total")) {
        return NextResponse.json({ error: message }, { status: 409 });
      }
      return NextResponse.json({ error: "Payment confirmation failed. Refresh and verify the transfer before trying again." }, { status: 500 });
    }
  }

  let assignedAgentName = "";
  if (hasAssignedAgentId && assignedAgentId !== null) {
    const [assignedAgent] = await supabaseAdminRequest<Array<{
      id: number;
      name: string;
      email_verified_at: string | null;
      account_status: string;
    }>>(`agent_accounts?id=eq.${assignedAgentId}&select=id,name,email_verified_at,account_status&limit=1`);
    if (!assignedAgent || !assignedAgent.email_verified_at || assignedAgent.account_status !== "approved") {
      return NextResponse.json({ error: "Choose an approved agent to own this order." }, { status: 409 });
    }
    assignedAgentName = assignedAgent.name;
  }

  /*
   * ---------------------------------------------------------
   * RIDER ASSIGNMENT
   * ---------------------------------------------------------
   *
   * We only run this section when riderId was actually
   * included in the request.
   *
   * riderId: number = assign rider
   * riderId: null   = unassign rider
   */

  let riderAssignmentEvent:
    | {
        order_id: number;
        event_type: string;
        note: string;
      }
    | null = null;

  let riderUpdates: Record<string, unknown> = {};
  const ridersToRelease: number[] = [];
  let riderToOccupy: number | null = null;

  if (hasRiderId) {
    /*
     * Get the current order so we know whether another
     * rider is already assigned.
     */
    const previousRiderId =
      typeof currentOrder.rider_id === "number"
        ? currentOrder.rider_id
        : null;

    /*
     * Determine whether the new value is:
     * - null = remove rider
     * - number = assign rider
     */
    const newRiderId =
      body.riderId === null
        ? null
        : typeof body.riderId === "number"
          ? body.riderId
          : null;

    /*
     * -------------------------------------------------------
     * UNASSIGN RIDER
     * -------------------------------------------------------
     */
    if (newRiderId === null) {
      if (previousRiderId !== null) {
        ridersToRelease.push(previousRiderId);

        riderAssignmentEvent = {
          order_id: id,
          event_type: "rider_unassigned",
          note: "Rider was removed from this order.",
        };
      }

      riderUpdates = {
        rider_id: null,
        rider_name: "",
        rider_phone: "",
      };
    } else {
      /*
       * -------------------------------------------------------
       * GET NEW RIDER
       * -------------------------------------------------------
       */
      const riders =
        await supabaseAdminRequest<
            Array<{
            id: number;
            name: string;
            phone: string;
            availability: "available" | "busy" | "offline";
            account_status?: string;
          }>
        >(
          `riders?id=eq.${newRiderId}&select=id,name,phone,availability,account_status`
        );

      const newRider = riders[0];

      if (!newRider) {
        return NextResponse.json(
          { error: "Rider not found" },
          { status: 404 }
        );
      }

      if (isAgent && newRider.account_status !== "approved") {
        return NextResponse.json({ error: "Only approved riders can be assigned by staff." }, { status: 403 });
      }

      /*
       * Don't allow an unavailable rider to be assigned
       * unless that rider is already assigned to this order.
       */
      if (
        newRider.availability !== "available" &&
        newRider.id !== previousRiderId
      ) {
        return NextResponse.json(
          {
            error: `Rider ${newRider.name} is currently ${newRider.availability}.`,
          },
          { status: 409 }
        );
      }

      /*
       * -------------------------------------------------------
       * FREE OLD RIDER
       * -------------------------------------------------------
       */
      if (
        previousRiderId !== null &&
        previousRiderId !== newRider.id
      ) {
        ridersToRelease.push(previousRiderId);
      }

      /*
       * -------------------------------------------------------
       * MARK NEW RIDER BUSY
       * -------------------------------------------------------
       */
      riderToOccupy = newRider.id;

      /*
       * -------------------------------------------------------
       * SAVE RIDER ON ORDER
       * -------------------------------------------------------
       *
       * Name and phone are copied onto the order as well.
       * rider_id remains the main relationship.
       */
      riderUpdates = {
        rider_id: newRider.id,
        rider_name: newRider.name,
        rider_phone: newRider.phone,
      };

      /*
       * Automatically move the order into rider_assigned
       * when a rider is assigned, unless the admin explicitly
       * supplied another status.
       */
      if (status === null) {
        riderUpdates.status = "rider_assigned";
      }

      if (previousRiderId !== newRider.id) {
        riderAssignmentEvent = {
          order_id: id,
          event_type: "rider_assigned",
          note: `${newRider.name} (${newRider.phone}) was assigned to this order.`,
        };
      }
    }
  }

  /*
   * ---------------------------------------------------------
   * NORMAL ORDER UPDATES
   * ---------------------------------------------------------
   */

  const updates = {
    ...riderUpdates,

    ...(status ? { status } : {}),
    ...(body.paymentStatus === "paid" ? { payment_status: "paid", payment_confirmed_at: new Date().toISOString(), status: "new" } : {}),
    ...(hasAssignedAgentId
      ? {
          assigned_agent_id: assignedAgentId,
          assigned_agent_name: assignedAgentName,
        }
      : {}),

    /*
     * These are retained for compatibility with your
     * existing admin dashboard.
     *
     * When riderId is supplied, the values from the actual
     * rider record above take priority.
     */
    ...(!hasRiderId &&
    typeof body.riderName === "string"
      ? { rider_name: body.riderName.trim() }
      : {}),

    ...(!hasRiderId &&
    typeof body.riderPhone === "string"
      ? { rider_phone: body.riderPhone.trim() }
      : {}),

    ...(typeof body.attentionReason === "string"
      ? { attention_reason: body.attentionReason.trim() }
      : {}),
  };

  if (
    Object.keys(updates).length === 0 &&
    typeof body.eventType !== "string" &&
    riderAssignmentEvent === null
  ) {
    return NextResponse.json(
      { error: "Choose a status or log an operation" },
      { status: 400 }
    );
  }

  /*
   * ---------------------------------------------------------
   * SAVE ORDER
   * ---------------------------------------------------------
   */

  const actor = agent
    ? { type: "agent" as const, id: agent.id, name: agent.name }
    : { type: "admin" as const, id: null, name: "Admin" };
  const eventType =
    typeof body.eventType === "string"
      ? body.eventType
      : riderAssignmentEvent?.event_type ?? "";
  const note =
    typeof body.note === "string"
      ? body.note.trim()
      : riderAssignmentEvent?.note ?? "";

  try {
    const result = await updateOrderWithAudit({
      orderId: id,
      expectedStatus: currentOrder.status,
      updates,
      actor,
      eventType,
      note,
      reason: typeof body.reason === "string" ? body.reason.trim() : "",
    });

    try {
      await Promise.all([
        ...ridersToRelease.map((riderId) =>
          supabaseAdminRequest(`riders?id=eq.${riderId}`, {
            method: "PATCH",
            body: JSON.stringify({ availability: "available" }),
          })
        ),
        ...(riderToOccupy === null
          ? []
          : [
              supabaseAdminRequest(`riders?id=eq.${riderToOccupy}`, {
                method: "PATCH",
                body: JSON.stringify({ availability: "busy" }),
              }),
            ]),
      ]);
    } catch (availabilityError) {
      console.error("Order updated but rider availability could not be synchronized", {
        orderId: id,
        error: availabilityError,
      });
      return NextResponse.json({
        error: "The order was updated, but rider availability could not be synchronized. Refresh and check the rider list.",
        order: result.order,
        event: result.event,
      }, { status: 500 });
    }

    return NextResponse.json({
      order: result.order,
      event: result.event,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown order update failure";
    console.error("Could not save audited order update", error);
    if (message.includes("Order not found")) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (
      message.includes("Order changed") ||
      message.includes("A reason is required") ||
      message.includes("no longer assigned") ||
      message.includes("Only administrators")
    ) {
      return NextResponse.json({ error: message }, { status: 409 });
    }
    return NextResponse.json({ error: "Order update failed. Please refresh and try again." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const cookieStore = await cookies();
  const agent = await getAuthenticatedAgent(cookieStore.get(agentCookieName)?.value);
  const isAgent = Boolean(agent);
  const isAdmin =
    !isAgent && isValidAdminSession(cookieStore.get(adminCookieName)?.value);

  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 401 });
  }

  let body: { id?: unknown; confirmation?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; confirmation?: unknown };
  } catch {
    return NextResponse.json({ error: "A valid order id and confirmation are required" }, { status: 400 });
  }

  const id = Number(body.id);
  if (!Number.isSafeInteger(id) || id <= 0 || body.confirmation !== String(id)) {
    return NextResponse.json({ error: "Type the order id to confirm deletion" }, { status: 400 });
  }

  try {
    const [order] = await supabaseAdminRequest<OrderReviewRecord[]>(
      `orders?id=eq.${id}&select=id,customer_name,customer_email,payment_status,status,created_at`
    );
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.payment_status?.trim().toLowerCase() === "paid") {
      return NextResponse.json({ error: "Paid orders cannot be deleted" }, { status: 409 });
    }
    if (!canDeleteReviewedOrder(order)) {
      return NextResponse.json({ error: "This order is not currently eligible for review deletion" }, { status: 409 });
    }

    const deleted = await supabaseAdminRequest<Array<{ id: number }>>(
      `orders?id=eq.${id}&or=(payment_status.is.null,payment_status.neq.paid)&select=id`,
      {
        method: "DELETE",
        headers: { Prefer: "return=representation" },
      }
    );
    if (!deleted.length) {
      return NextResponse.json({ error: "Order was not deleted; it may now be paid or no longer exist" }, { status: 409 });
    }

    console.warn("Admin permanently deleted a flagged unpaid order", {
      orderId: id,
      reasons: getOrderReviewReasons(order),
    });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("Could not delete flagged order", error);
    return NextResponse.json({ error: "Order deletion failed. Please try again or contact support." }, { status: 500 });
  }
}
