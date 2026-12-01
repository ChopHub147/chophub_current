"use client";

import { useEffect, useState } from "react";

type LedgerEntry = {
  id: number;
  order_id?: number | null;
  payout_id?: number | null;
  entry_type: string;
  amount: number | string;
  gross_amount: number | string;
  fee_amount: number | string;
  description: string;
  metadata?: { payment_reference?: string; legacy_customer_price_model?: boolean };
  created_at: string;
};

type EarningsSnapshot = {
  balance: { totalEarned: number; totalPaid: number; available: number };
  entries: LedgerEntry[];
};

function naira(value: number | string) {
  return `₦${Number(value || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function entryLabel(entry: LedgerEntry) {
  if (entry.entry_type === "payout") return "Manual payout";
  if (entry.entry_type === "vendor_charge") return "Vendor charge";
  if (entry.entry_type === "vendor_earning" && entry.metadata?.legacy_customer_price_model) return "Legacy estimate (excluded)";
  if (entry.entry_type === "vendor_earning") return "Order earnings";
  if (entry.entry_type === "adjustment") return "Account adjustment";
  return entry.entry_type.replaceAll("_", " ");
}

export default function VendorPortal({ vendor }: { vendor: { vendorId: number; name: string; email: string } }) {
  const [snapshot, setSnapshot] = useState<EarningsSnapshot | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/vendor/earnings", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as EarningsSnapshot & { error?: string };
        if (!response.ok) throw new Error(result.error || "Vendor earnings could not be loaded.");
        return result;
      })
      .then((result) => {
        if (active) setSnapshot(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Vendor earnings could not be loaded.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, []);

  const signOut = async () => {
    await fetch("/api/vendor/login", { method: "DELETE" });
    window.location.assign("/vendor");
  };

  return (
    <main className="min-h-screen bg-[#f7fbf7] text-slate-900">
      <header className="border-b border-emerald-100 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-700">ChopHub · Vendor portal</p>
            <h1 className="mt-1 text-xl font-bold">{vendor.name}</h1>
            <p className="text-sm text-slate-500">{vendor.email}</p>
          </div>
          <button type="button" onClick={signOut} className="min-h-10 border border-slate-300 px-3 text-sm font-semibold hover:bg-slate-50">Sign out</button>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-7 sm:px-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Earnings ledger</h2>
          <p className="mt-1 text-sm text-slate-600">ChopHub records the vendor-confirmed charge for each order and the actual payout sent to you.</p>
        </div>

        {error && <p role="alert" className="mt-5 border-l-4 border-red-500 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <BalanceCard label="Available for payout" value={snapshot?.balance.available ?? 0} highlighted />
          <BalanceCard label="Total vendor charges" value={snapshot?.balance.totalEarned ?? 0} />
          <BalanceCard label="Total paid out" value={snapshot?.balance.totalPaid ?? 0} />
        </div>

        <section className="mt-7 border border-emerald-100 bg-white">
          <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
            <h3 className="font-semibold">Recent activity</h3>
          </div>
          {isLoading ? <p className="p-5 text-sm text-slate-500">Loading earnings...</p> : !snapshot?.entries.length ? (
            <p className="p-5 text-sm text-slate-500">No vendor charges or payouts have been recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {snapshot.entries.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <div>
                    <p className="text-sm font-semibold">{entryLabel(entry)}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{entry.description}{entry.order_id ? ` · Order #${entry.order_id}` : ""}{entry.metadata?.payment_reference ? ` · Ref: ${entry.metadata.payment_reference}` : ""}</p>
                    {entry.entry_type === "vendor_earning" && entry.metadata?.legacy_customer_price_model && <p className="mt-0.5 text-xs text-amber-700">This old customer-price estimate is preserved for history and excluded from your current balance.</p>}
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${Number(entry.amount) < 0 ? "text-slate-600" : "text-emerald-800"}`}>{naira(entry.amount)}</p>
                    <time className="text-xs text-slate-500" dateTime={entry.created_at}>{new Date(entry.created_at).toLocaleString()}</time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </main>
  );
}

function BalanceCard({ label, value, highlighted = false }: { label: string; value: number; highlighted?: boolean }) {
  return (
    <div className={`border p-4 ${highlighted ? "border-emerald-700 bg-emerald-800 text-white" : "border-emerald-100 bg-white"}`}>
      <p className={`text-sm ${highlighted ? "text-emerald-100" : "text-slate-500"}`}>{label}</p>
      <p className="mt-1 text-2xl font-bold">{naira(value)}</p>
    </div>
  );
}
