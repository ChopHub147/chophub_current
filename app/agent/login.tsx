"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function AgentLogin() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setStatusMessage("");
    setIsSubmitting(true);
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    try {
      const response = await fetch(mode === "signup" ? "/api/agent/signup" : "/api/agent/login", {
        method: "POST",
        ...(mode === "signup" ? {} : { headers: { "Content-Type": "application/json" } }),
        body: mode === "signup" ? formData : JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) {
        setError(result.error || "That request could not be completed.");
        return;
      }
      if (mode === "signup") {
        setStatusMessage(result.message || "Check your email to verify your account, then wait for admin approval.");
        setMode("signin");
        formElement.reset();
        return;
      }
      router.refresh();
    } catch {
      setError("ChopHub could not reach the server. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f7f1] px-4 py-10 text-slate-900">
      <form onSubmit={submit} className="w-full max-w-xl border border-emerald-100 bg-white p-7 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">ChopHub · Operations</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{mode === "signin" ? "Staff sign in" : "Apply for an agent account"}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{mode === "signin" ? "Coordinate vendor confirmations, pickups, and rider handoffs." : "Verify your email, then wait for an administrator to approve your access."}</p>
        {statusMessage && <p role="status" className="mt-4 border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{statusMessage}</p>}
        {mode === "signup" && (
          <>
            <label className="mt-7 block text-sm font-semibold text-slate-800">
              Full legal name
              <input name="name" type="text" autoComplete="name" minLength={2} maxLength={100} required className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
            </label>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-800">Phone number
                <input name="phone" type="tel" autoComplete="tel" required placeholder="+234..." className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">WhatsApp number
                <input name="whatsapp" type="tel" required placeholder="+234..." className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">Service area
                <input name="serviceArea" type="text" autoComplete="address-level2" maxLength={120} required placeholder="City / areas you can cover" className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">Date of birth
                <input name="dateOfBirth" type="date" autoComplete="bday" required className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">Emergency contact name
                <input name="emergencyContactName" type="text" autoComplete="off" maxLength={100} required className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">Emergency contact phone
                <input name="emergencyContactPhone" type="tel" autoComplete="off" required placeholder="+234..." className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">Bank name
                <input name="bankName" type="text" autoComplete="off" maxLength={100} required className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">Account name
                <input name="bankAccountName" type="text" autoComplete="off" maxLength={100} required className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-800 sm:col-span-2">Bank account number
                <input name="bankAccountNumber" type="text" inputMode="numeric" autoComplete="off" minLength={6} maxLength={34} required className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-800 sm:col-span-2">Profile photo <span className="font-normal text-slate-500">(optional, JPG/PNG/WebP, up to 4 MB)</span>
                <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1.5 block min-h-11 w-full border border-slate-300 px-3 py-2 text-sm font-normal" />
                <span className="mt-1 block text-xs font-normal text-slate-500">Private: only you and ChopHub admins can view this photo.</span>
              </label>
            </div>
          </>
        )}
        <label className="mt-7 block text-sm font-semibold text-slate-800">
          Email address
          <input name="email" type="email" autoComplete="username" required className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
        </label>
        <label className="mt-4 block text-sm font-semibold text-slate-800">
          Password
          <input name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={mode === "signup" ? 10 : 1} maxLength={128} required className="mt-1.5 min-h-11 w-full border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          {mode === "signup" && <span className="mt-1 block text-xs font-normal text-slate-500">Use at least 10 characters.</span>}
        </label>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={isSubmitting} className="mt-6 min-h-11 w-full bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60">
          {isSubmitting ? "Please wait..." : mode === "signin" ? "Open operations portal" : "Create agent account"}
        </button>
        <p className="mt-5 text-center text-sm text-slate-600">
          {mode === "signin" ? "Need staff access?" : "Already have an account?"}{" "}
          <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setStatusMessage(""); }} className="font-semibold text-emerald-800 underline underline-offset-2">
            {mode === "signin" ? "Apply for an account" : "Sign in"}
          </button>
        </p>
      </form>
    </main>
  );
}