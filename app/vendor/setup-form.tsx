"use client";

import { useState } from "react";

export default function VendorSetupForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/vendor/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Vendor portal setup failed.");
      setComplete(true);
    } catch (setupError) {
      setError(setupError instanceof Error ? setupError.message : "Vendor portal setup failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7fbf7] px-4 py-10 text-slate-900">
      <section className="w-full max-w-md border border-emerald-100 bg-white p-7 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">ChopHub · Vendor portal</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">{complete ? "Password saved" : "Set your password"}</h1>
        {complete ? (
          <div>
            <p className="mt-2 text-sm leading-6 text-slate-600">Your vendor account is ready. Sign in to view your ledger.</p>
            <a href="/vendor" className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white">Go to vendor sign in</a>
          </div>
        ) : !token ? (
          <p className="mt-2 text-sm leading-6 text-slate-600">This setup link is missing or invalid. Ask an administrator to send a new one.</p>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-semibold">New password
              <input required type="password" minLength={10} maxLength={128} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" />
            </label>
            <label className="block text-sm font-semibold">Confirm password
              <input required type="password" minLength={10} maxLength={128} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" />
            </label>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
            <button type="submit" disabled={isSubmitting} className="w-full rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{isSubmitting ? "Saving..." : "Save password"}</button>
          </form>
        )}
      </section>
    </main>
  );
}
