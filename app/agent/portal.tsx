"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type OrderStatus = "new" | "vendor_confirmation" | "vendors_confirmed" | "rider_assigned" | "pickup_in_progress" | "items_collected" | "out_for_delivery" | "delivered" | "exception" | "cancelled";
type OrderEvent = {
  id: number;
  event_type: string;
  note: string;
  created_at: string;
  actor_type?: "admin" | "agent" | "rider" | "system" | null;
  actor_id?: number | null;
  actor_name?: string | null;
  from_status?: string | null;
  to_status?: string | null;
  reason?: string | null;
};
type OrderItem = { id: number; product_name?: string; meal_name?: string; quantity: number };
type PickupVendor = { id: number; name: string; address?: string; itemIds?: string[] };
type DispatchOrder = {
  id: number;
  customer_name: string;
  customer_phone: string;
  delivery_address?: string;
  delivery_area: string;
  pickup_vendors?: PickupVendor[];
  status: OrderStatus;
  rider_id?: number;
  rider_name?: string;
  rider_phone?: string;
  assigned_agent_id?: number | null;
  assigned_agent_name?: string | null;
  payment_status?: string | null;
  attention_reason?: string;
  created_at: string;
  items?: OrderItem[];
  events?: OrderEvent[];
};
type Rider = { id: number; name: string; phone: string; base_area: string; availability: "available" | "busy" | "offline" };
type Vendor = { id: number; name: string; phone: string; address: string };
type BoardView = "active" | "completed";
type AgentEarnings = {
  balance: { totalEarned: number; totalPaid: number; available: number };
  entries: Array<{ id: number; order_id: number | null; entry_type: string; amount: number | string; description: string; created_at: string }>;
};
type AgentProfile = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  whatsapp: string | null;
  service_area: string | null;
  date_of_birth: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  profile_photo_url: string | null;
};
type AgentProfileDraft = {
  phone: string;
  whatsapp: string;
  serviceArea: string;
  dateOfBirth: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
};

const emptyProfileDraft: AgentProfileDraft = {
  phone: "",
  whatsapp: "",
  serviceArea: "",
  dateOfBirth: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  bankName: "",
  bankAccountName: "",
  bankAccountNumber: "",
};

function naira(value: number | string) {
  return `₦${Number(value || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

async function fetchDispatchBoard() {
  const [ordersResponse, ridersResponse, vendorsResponse] = await Promise.all([
    fetch("/api/orders", { cache: "no-store" }),
    fetch("/api/agent/riders", { cache: "no-store" }),
    fetch("/api/agent/vendors", { cache: "no-store" }),
  ]);
  if ([ordersResponse, ridersResponse, vendorsResponse].some((response) => response.status === 401)) {
    throw new Error("Your staff session has expired. Sign in again.");
  }
  if (!ordersResponse.ok || !ridersResponse.ok || !vendorsResponse.ok) throw new Error("Operations data could not be loaded. Refresh to try again.");
  const [orders, riders, vendors] = await Promise.all([
    ordersResponse.json() as Promise<DispatchOrder[]>,
    ridersResponse.json() as Promise<Rider[]>,
    vendorsResponse.json() as Promise<Vendor[]>,
  ]);
  return { orders, riders, vendors };
}

const statusNames: Record<OrderStatus, string> = {
  new: "New", vendor_confirmation: "Vendor calls", vendors_confirmed: "Vendors confirmed",
  rider_assigned: "Rider assigned", pickup_in_progress: "Pickup in progress", items_collected: "Items collected",
  out_for_delivery: "Out for delivery", delivered: "Delivered", exception: "Needs attention", cancelled: "Cancelled",
};

const expectedAgentProgressions: Partial<Record<OrderStatus, OrderStatus[]>> = {
  rider_assigned: ["pickup_in_progress", "exception"],
  pickup_in_progress: ["items_collected", "exception"],
  items_collected: ["out_for_delivery", "exception"],
  out_for_delivery: ["delivered", "exception"],
  exception: ["pickup_in_progress", "items_collected", "out_for_delivery", "delivered"],
};

export default function AgentPortal({ agent }: { agent: { id: number; name: string; email: string } }) {
  const router = useRouter();
  const [orders, setOrders] = useState<DispatchOrder[]>([]);
  const [riders, setRiders] = useState<Rider[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [view, setView] = useState<BoardView>("active");
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [savingOrderId, setSavingOrderId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [earnings, setEarnings] = useState<AgentEarnings | null>(null);
  const [earningsError, setEarningsError] = useState("");
  const [profile, setProfile] = useState<AgentProfile | null>(null);
  const [profileDraft, setProfileDraft] = useState<AgentProfileDraft>(emptyProfileDraft);
  const [profileError, setProfileError] = useState("");
  const [profileNotice, setProfileNotice] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const loadBoard = async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    try {
      const board = await fetchDispatchBoard();
      setError("");
      setOrders(board.orders);
      setRiders(board.riders);
      setVendors(board.vendors);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Operations data could not be loaded.";
      if (message === "Your staff session has expired. Sign in again.") router.refresh();
      setError(message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    let isCurrent = true;
    fetchDispatchBoard().then((board) => {
      if (!isCurrent) return;
      setOrders(board.orders);
      setRiders(board.riders);
      setVendors(board.vendors);
    }).catch((loadError: unknown) => {
      if (!isCurrent) return;
      const message = loadError instanceof Error ? loadError.message : "Operations data could not be loaded.";
      if (message === "Your staff session has expired. Sign in again.") window.location.reload();
      setError(message);
    }).finally(() => {
      if (isCurrent) setIsLoading(false);
    });
    return () => { isCurrent = false; };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/agent/earnings", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as AgentEarnings & { error?: string };
        if (!response.ok) throw new Error(result.error || "Agent earnings could not be loaded.");
        return result;
      })
      .then((result) => { if (active) setEarnings(result); })
      .catch((loadError: unknown) => {
        if (active) setEarningsError(loadError instanceof Error ? loadError.message : "Agent earnings could not be loaded.");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/agent/profile", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { profile?: AgentProfile; error?: string };
        if (!response.ok || !result.profile) throw new Error(result.error || "Your profile could not be loaded.");
        return result.profile;
      })
      .then((result) => {
        if (!active) return;
        setProfile(result);
        setProfileDraft({
          phone: result.phone || "",
          whatsapp: result.whatsapp || "",
          serviceArea: result.service_area || "",
          dateOfBirth: result.date_of_birth || "",
          emergencyContactName: result.emergency_contact_name || "",
          emergencyContactPhone: result.emergency_contact_phone || "",
          bankName: result.bank_name || "",
          bankAccountName: result.bank_account_name || "",
          bankAccountNumber: result.bank_account_number || "",
        });
      })
      .catch((loadError: unknown) => {
        if (active) setProfileError(loadError instanceof Error ? loadError.message : "Your profile could not be loaded.");
      });
    return () => { active = false; };
  }, []);

  const saveProfile = async () => {
    setIsSavingProfile(true);
    setProfileError("");
    setProfileNotice("");
    try {
      const response = await fetch("/api/agent/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileDraft),
      });
      const result = await response.json() as { profile?: AgentProfile; error?: string };
      if (!response.ok || !result.profile) throw new Error(result.error || "Your profile could not be saved.");
      setProfile(result.profile);
      setProfileNotice("Your contact and payout details were saved.");
    } catch (saveError) {
      setProfileError(saveError instanceof Error ? saveError.message : "Your profile could not be saved.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const uploadProfilePhoto = async (file: File) => {
    setIsUploadingPhoto(true);
    setProfileError("");
    setProfileNotice("");
    try {
      const formData = new FormData();
      formData.set("photo", file);
      const response = await fetch("/api/agent/profile/photo", { method: "POST", body: formData });
      const result = await response.json() as { profilePhotoUrl?: string | null; error?: string };
      if (!response.ok) throw new Error(result.error || "Your profile photo could not be saved.");
      setProfile((current) => current ? { ...current, profile_photo_url: result.profilePhotoUrl || null } : current);
      setProfileNotice("Your private profile photo was updated.");
    } catch (uploadError) {
      setProfileError(uploadError instanceof Error ? uploadError.message : "Your profile photo could not be saved.");
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const dispatchOrders = orders.filter((order) => view === "completed" ? order.status === "delivered" : order.status !== "delivered" && order.status !== "cancelled");
  const visibleOrders = dispatchOrders.filter((order) => {
    const text = `${order.id} ${order.customer_name} ${order.customer_phone} ${order.delivery_area} ${order.pickup_vendors?.map((vendor) => vendor.name).join(" ") || ""}`.toLowerCase();
    return text.includes(query.trim().toLowerCase());
  });
  const unpaidCount = orders.filter((order) => order.payment_status && order.payment_status !== "paid" && order.status !== "delivered").length;

  const updateOrder = async (order: DispatchOrder, fields: { status?: OrderStatus; riderId?: number }, eventType: string, note: string, reason = "") => {
    setSavingOrderId(order.id);
    setError("");
    try {
      const response = await fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: order.id, ...fields, eventType, note, ...(reason ? { reason } : {}) }),
      });
      const result = await response.json() as { error?: string; order?: Partial<DispatchOrder>; event?: OrderEvent; assignmentEvent?: OrderEvent };
      if (!response.ok) throw new Error(result.error || "That dispatch update could not be saved.");
      setOrders((current) => current.map((item) => item.id === order.id ? {
        ...item,
        ...(result.order || {}),
        status: fields.status || (fields.riderId ? "rider_assigned" : item.status),
        events: [result.event, result.assignmentEvent, ...(item.events || [])].filter((event): event is OrderEvent => Boolean(event)),
      } : item));
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "That dispatch update could not be saved.");
    } finally {
      setSavingOrderId(null);
    }
  };

  const signOut = async () => {
    await fetch("/api/agent/logout", { method: "POST" });
    router.refresh();
  };

  return (
    <main className="min-h-screen bg-[#f4f7f2] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-700">ChopHub · Staff · {agent.name}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Dispatch desk</h1>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => void loadBoard(true)} disabled={isRefreshing} aria-label="Refresh orders" title="Refresh orders" className="min-h-10 border border-slate-300 px-3 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60">
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
            <button type="button" onClick={signOut} className="min-h-10 border border-slate-300 px-3 text-sm font-semibold hover:bg-slate-50">Sign out</button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid grid-cols-2 border-y border-slate-200 bg-white sm:grid-cols-4">
          <Metric label="Active orders" value={orders.filter((order) => order.status !== "delivered" && order.status !== "cancelled").length} />
          <Metric label="Awaiting vendor calls" value={orders.filter((order) => order.status === "new" || order.status === "vendor_confirmation").length} />
          <Metric label="Need a rider" value={orders.filter((order) => !order.rider_id && order.status !== "delivered" && order.status !== "cancelled").length} />
          <Metric label="Payment hold" value={unpaidCount} alert={unpaidCount > 0} />
        </div>

        <section className="mt-5 border border-emerald-100 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Commission earnings</h2>
              <p className="mt-1 text-sm text-slate-600">Commissions are credited after a paid order is delivered.</p>
            </div>
            <p className="text-right"><span className="block text-xs font-semibold uppercase text-slate-500">Available</span><strong className="text-xl text-emerald-800">{naira(earnings?.balance.available ?? 0)}</strong></p>
          </div>
          {earningsError && <p role="alert" className="mt-3 text-sm text-amber-800">{earningsError}</p>}
          {earnings && <div className="mt-3 grid gap-2 border-t border-slate-100 pt-3 text-sm sm:grid-cols-2">
            <p>Total earned: <strong>{naira(earnings.balance.totalEarned)}</strong></p>
            <p>Total paid out: <strong>{naira(earnings.balance.totalPaid)}</strong></p>
            {earnings.entries.length > 0 && <ul className="space-y-2 sm:col-span-2">{earnings.entries.slice(0, 5).map((entry) => <li key={entry.id} className="flex justify-between gap-3 border-t border-slate-100 pt-2"><span>{entry.description}{entry.order_id ? ` · Order #${entry.order_id}` : ""}<time className="block text-xs text-slate-500">{new Date(entry.created_at).toLocaleString()}</time></span><strong>{naira(entry.amount)}</strong></li>)}</ul>}
            {earnings.entries.length === 0 && <p className="text-slate-500 sm:col-span-2">No commissions or payouts recorded yet.</p>}
          </div>}
        </section>

        <details className="mt-5 border border-emerald-100 bg-white p-4 sm:p-5">
          <summary className="cursor-pointer text-lg font-bold">My profile &amp; payout details</summary>
          <p className="mt-1 text-sm text-slate-600">These details and your photo are private to you and ChopHub admins. Your photo is optional and is never shown to customers, vendors, or other agents.</p>
          {profileError && <p role="alert" className="mt-3 border-l-4 border-red-500 bg-red-50 px-3 py-2 text-sm text-red-800">{profileError}</p>}
          {profileNotice && <p role="status" className="mt-3 border-l-4 border-emerald-600 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{profileNotice}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {profile?.profile_photo_url
              ? <img src={profile.profile_photo_url} alt="Your private agent profile" className="h-20 w-20 rounded-full border border-slate-200 object-cover" />
              : <div aria-label="No profile photo uploaded" className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-2xl font-bold text-slate-400">{profile?.name.slice(0, 1).toUpperCase() || "?"}</div>}
            <label className="block text-sm font-semibold text-slate-800">Optional profile photo
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={isUploadingPhoto} onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadProfilePhoto(file);
                event.currentTarget.value = "";
              }} className="mt-1.5 block min-h-10 max-w-full border border-slate-300 px-2 py-1 text-sm font-normal" />
              <span className="mt-1 block text-xs font-normal text-slate-500">{isUploadingPhoto ? "Uploading..." : "JPG, PNG, or WebP · up to 4 MB"}</span>
            </label>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <ReadOnlyField label="Full name" value={profile?.name || ""} />
            <ReadOnlyField label="Email" value={profile?.email || ""} />
            <ProfileInput label="Phone number" type="tel" value={profileDraft.phone} onChange={(phone) => setProfileDraft((current) => ({ ...current, phone }))} />
            <ProfileInput label="WhatsApp number" type="tel" value={profileDraft.whatsapp} onChange={(whatsapp) => setProfileDraft((current) => ({ ...current, whatsapp }))} />
            <ProfileInput label="Service area" value={profileDraft.serviceArea} onChange={(serviceArea) => setProfileDraft((current) => ({ ...current, serviceArea }))} />
            <ProfileInput label="Date of birth" type="date" value={profileDraft.dateOfBirth} onChange={(dateOfBirth) => setProfileDraft((current) => ({ ...current, dateOfBirth }))} />
            <ProfileInput label="Emergency contact name" value={profileDraft.emergencyContactName} onChange={(emergencyContactName) => setProfileDraft((current) => ({ ...current, emergencyContactName }))} />
            <ProfileInput label="Emergency contact phone" type="tel" value={profileDraft.emergencyContactPhone} onChange={(emergencyContactPhone) => setProfileDraft((current) => ({ ...current, emergencyContactPhone }))} />
            <ProfileInput label="Bank name" value={profileDraft.bankName} onChange={(bankName) => setProfileDraft((current) => ({ ...current, bankName }))} />
            <ProfileInput label="Account name" value={profileDraft.bankAccountName} onChange={(bankAccountName) => setProfileDraft((current) => ({ ...current, bankAccountName }))} />
            <ProfileInput label="Bank account number" inputMode="numeric" value={profileDraft.bankAccountNumber} onChange={(bankAccountNumber) => setProfileDraft((current) => ({ ...current, bankAccountNumber }))} />
          </div>
          <button type="button" onClick={() => void saveProfile()} disabled={isSavingProfile} className="mt-4 min-h-10 bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{isSavingProfile ? "Saving..." : "Save profile details"}</button>
        </details>

        <div className="mt-6 flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-lg font-bold">Order coordination</h2>
            <p className="mt-1 text-sm text-slate-600">Vendor and rider handoffs, in one queue.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex border border-slate-300 bg-white p-1" role="group" aria-label="Order view">
              <button type="button" onClick={() => setView("active")} aria-pressed={view === "active"} className={`px-3 py-2 text-sm font-semibold ${view === "active" ? "bg-emerald-700 text-white" : "text-slate-600 hover:bg-slate-100"}`}>Active</button>
              <button type="button" onClick={() => setView("completed")} aria-pressed={view === "completed"} className={`px-3 py-2 text-sm font-semibold ${view === "completed" ? "bg-emerald-700 text-white" : "text-slate-600 hover:bg-slate-100"}`}>Delivered</button>
            </div>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search order, customer, area" aria-label="Search orders" className="min-h-10 w-full border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-600 sm:w-64" />
          </div>
        </div>

        {error && <p role="alert" className="mt-4 border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-sm text-amber-900">{error}</p>}
        {isLoading ? <p className="py-12 text-center text-sm text-slate-500">Loading dispatch board...</p> : visibleOrders.length === 0 ? <p className="py-12 text-center text-sm text-slate-500">{query ? "No orders match that search." : view === "completed" ? "No delivered orders yet." : "No active orders."}</p> : (
          <div className="mt-4 space-y-3">
            {visibleOrders.map((order) => <OrderCard key={`${order.id}-${order.status}`} order={order} riders={riders} vendors={vendors} isSaving={savingOrderId === order.id} onUpdate={updateOrder} />)}
          </div>
        )}
      </section>
    </main>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return <label className="block text-sm font-semibold text-slate-700">{label}<input type="text" readOnly value={value} className="mt-1.5 min-h-10 w-full border border-slate-200 bg-slate-50 px-3 py-2 font-normal text-slate-600" /></label>;
}

function ProfileInput({ label, value, onChange, type = "text", inputMode }: { label: string; value: string; onChange: (value: string) => void; type?: string; inputMode?: "numeric" }) {
  return <label className="block text-sm font-semibold text-slate-700">{label}<input type={type} inputMode={inputMode} value={value} required onChange={(event) => onChange(event.target.value)} className="mt-1.5 min-h-10 w-full border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus:border-emerald-600 focus:outline-none" /></label>;
}

function Metric({ label, value, alert = false }: { label: string; value: number; alert?: boolean }) {
  return <div className="border-r border-slate-200 px-4 py-4 last:border-r-0 sm:px-5"><p className={`text-2xl font-bold tabular-nums ${alert ? "text-amber-700" : "text-slate-900"}`}>{value}</p><p className="mt-1 text-xs font-semibold text-slate-500 sm:text-sm">{label}</p></div>;
}

function OrderCard({ order, riders, vendors, isSaving, onUpdate }: { order: DispatchOrder; riders: Rider[]; vendors: Vendor[]; isSaving: boolean; onUpdate: (order: DispatchOrder, fields: { status?: OrderStatus; riderId?: number }, eventType: string, note: string, reason?: string) => Promise<void> }) {
  const [statusDraft, setStatusDraft] = useState<OrderStatus>(order.status);
  const [correctionReason, setCorrectionReason] = useState("");
  const paymentHold = Boolean(order.payment_status && order.payment_status !== "paid");
  const availableRiders = riders.filter((rider) => rider.availability === "available" || rider.id === order.rider_id);
  const lastStatusEvent = order.events?.find((event) => event.from_status && event.to_status);
  const needsCorrectionReason =
    statusDraft !== order.status &&
    lastStatusEvent?.actor_type === "rider" &&
    lastStatusEvent.to_status === order.status &&
    !expectedAgentProgressions[order.status]?.includes(statusDraft);

  return (
    <article className="border border-slate-200 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Order #{order.id}</p>
          <h3 className="mt-1 text-lg font-bold">{order.customer_name || "Customer"}</h3>
          <p className="mt-0.5 text-sm text-slate-600">{order.delivery_area} · {new Date(order.created_at).toLocaleString()}</p>
          <p className="mt-1 text-xs font-semibold text-emerald-800">{order.assigned_agent_name ? `Responsible agent: ${order.assigned_agent_name}` : "Unclaimed order · you become responsible when you update it"}</p>
        </div>
        <span className="border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">{statusNames[order.status] || order.status}</span>
      </div>

      {paymentHold && <p className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 sm:px-5">Fulfilment paused until payment is confirmed by an administrator.</p>}

      <div className="grid gap-5 px-4 py-4 sm:px-5 lg:grid-cols-[1fr_1fr_0.9fr]">
        <section>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Customer & drop-off</h4>
          <p className="mt-2 text-sm font-semibold">{order.customer_phone || "No phone provided"}</p>
          <p className="mt-1 text-sm leading-5 text-slate-600">{order.delivery_address || order.delivery_area}</p>
          {order.customer_phone && <a href={`tel:${order.customer_phone}`} className="mt-3 inline-flex min-h-9 items-center border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Call customer</a>}
          {order.items?.length ? <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-700">{order.items.map((item) => <li key={item.id}>{item.product_name || item.meal_name || "Order item"} <span className="text-slate-500">× {item.quantity}</span></li>)}</ul> : null}
        </section>

        <section>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Vendor pickups</h4>
          {order.pickup_vendors?.length ? <ul className="mt-2 divide-y divide-slate-100">{order.pickup_vendors.map((pickup) => {
            const vendor = vendors.find((item) => item.id === pickup.id);
            const phone = vendor?.phone;
            return <li key={pickup.id} className="py-2 first:pt-0"><p className="text-sm font-semibold">{pickup.name || vendor?.name || `Vendor #${pickup.id}`}</p><p className="mt-0.5 text-xs text-slate-500">{pickup.address || vendor?.address || "Address not listed"}</p>{phone && <a href={`tel:${phone}`} className="mt-1 inline-block text-sm font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-2">Call {phone}</a>}</li>;
          })}</ul> : <p className="mt-2 text-sm text-slate-500">No vendor pickup details on this order.</p>}
        </section>

        <section>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Rider handoff</h4>
          {order.rider_name && <p className="mt-2 text-sm font-semibold">{order.rider_name}{order.rider_phone ? ` · ${order.rider_phone}` : ""}</p>}
          <label className="mt-2 block text-xs font-semibold text-slate-600">Assign approved, available rider
            <select value={order.rider_id ?? ""} disabled={paymentHold || isSaving || availableRiders.length === 0} onChange={(event) => {
              const rider = availableRiders.find((item) => item.id === Number(event.target.value));
              if (rider) onUpdate(order, { riderId: rider.id }, "rider_assigned", `${rider.name} (${rider.phone}) was assigned to this order.`);
            }} className="mt-1 block min-h-10 w-full border border-slate-300 bg-white px-2 text-sm text-slate-900 disabled:bg-slate-100">
              <option value="">{availableRiders.length ? "Select rider" : "No available riders"}</option>
              {availableRiders.map((rider) => <option key={rider.id} value={rider.id}>{rider.name} · {rider.base_area || "No area"}</option>)}
            </select>
          </label>
          {order.rider_phone && <a href={`tel:${order.rider_phone}`} className="mt-2 inline-block text-sm font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-2">Call rider</a>}
        </section>
      </div>

      <div className="grid gap-3 border-t border-slate-100 px-4 py-3 sm:px-5 sm:grid-cols-[minmax(12rem,1fr)_2fr_auto] sm:items-end">
        <label className="block text-xs font-semibold text-slate-600">Update order status
          <select value={statusDraft} disabled={isSaving} onChange={(event) => { setStatusDraft(event.target.value as OrderStatus); setCorrectionReason(""); }} className="mt-1 block min-h-10 w-full border border-slate-300 bg-white px-2 text-sm text-slate-900 disabled:bg-slate-100">
            {Object.entries(statusNames).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
          </select>
        </label>
        {needsCorrectionReason ? (
          <label className="block text-xs font-semibold text-amber-900">Reason for correcting the rider’s update
            <textarea required value={correctionReason} onChange={(event) => setCorrectionReason(event.target.value)} maxLength={500} className="mt-1 block min-h-10 w-full border border-amber-300 bg-amber-50 px-3 py-2 text-sm" />
          </label>
        ) : <p className="text-xs text-slate-500">Changes are recorded with your staff account.</p>}
        <button type="button" disabled={isSaving || paymentHold && !["new", "cancelled", "exception"].includes(statusDraft) || statusDraft === order.status || Boolean(needsCorrectionReason && !correctionReason.trim())} onClick={() => void onUpdate(order, { status: statusDraft }, "status_updated", `Status changed from ${statusNames[order.status]} to ${statusNames[statusDraft]}.`, correctionReason.trim())} className="min-h-10 bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45">
          {isSaving ? "Saving..." : "Save status"}
        </button>
      </div>

      {order.events?.length ? <details className="border-t border-slate-100 px-4 py-3 sm:px-5"><summary className="cursor-pointer text-xs font-bold uppercase tracking-wider text-slate-500">Recent activity ({order.events.length})</summary><ul className="mt-2 space-y-1">{order.events.slice(0, 5).map((event) => <li key={event.id} className="text-xs text-slate-600">{new Date(event.created_at).toLocaleString()} · {event.actor_type ? `${event.actor_type}${event.actor_name ? ` · ${event.actor_name}` : ""}` : "Recorded activity"}{event.from_status && event.to_status ? ` · ${statusNames[event.from_status as OrderStatus] || event.from_status} → ${statusNames[event.to_status as OrderStatus] || event.to_status}` : ""} · {event.note || event.event_type}{event.reason ? ` · Reason: ${event.reason}` : ""}</li>)}</ul></details> : null}
    </article>
  );
}
