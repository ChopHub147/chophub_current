"use client";

import Link from "next/link";
import { useState } from "react";

export default function VendorLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/vendor/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Vendor sign-in failed.");
      window.location.assign("/vendor");
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "Vendor sign-in failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7fbf7] px-4 py-10 text-slate-900">
      <section className="w-full max-w-md border border-emerald-100 bg-white p-7 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">ChopHub · Vendor portal</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">Vendor sign in</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">View your order earnings, available balance, and payout history.</p>
        <form onSubmit={signIn} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold">Email
            <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" />
          </label>
          <label className="block text-sm font-semibold">Password
            <input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" />
          </label>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
          <button type="submit" disabled={isSubmitting} className="w-full rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{isSubmitting ? "Signing in..." : "Sign in"}</button>
        </form>
        <p className="mt-5 text-sm text-slate-600">Need to join ChopHub? <Link href="/vendor/signup" className="font-semibold text-emerald-800 underline">Apply as a vendor</Link></p>
        <p className="mt-2 text-xs leading-5 text-slate-500">Vendor portal access is created by an administrator. If you have been approved but have not received a setup email, contact ChopHub.</p>
      </section>
    </main>
  );
}
