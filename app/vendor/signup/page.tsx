"use client";

import Link from "next/link";
import { useState } from "react";

const businessTypes = [
  "Restaurant / Food Seller",
  "Meat / Poultry / Fish",
  "Grocery / Supermarket",
  "Bakery / Confectionery",
  "Fresh Food / Produce",
  "Other",
];
const openingDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type DaySchedule = { opening: string; closing: string; available: boolean };

function emptySchedule(): Record<string, DaySchedule> {
  return Object.fromEntries(openingDays.map((day) => [day, { opening: "", closing: "", available: false }]));
}

type ApplicationForm = {
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  whatsapp: string;
  businessType: string;
  address: string;
  area: string;
  landmark: string;
  yearsInBusiness: string;
  description: string;
  supplyItems: string;
  accountName: string;
  bankName: string;
  accountNumber: string;
  paymentContact: string;
  schedule: Record<string, DaySchedule>;
  website: string;
};

function emptyForm(): ApplicationForm {
  return {
  businessName: "",
  ownerName: "",
  email: "",
  phone: "",
  whatsapp: "",
  businessType: "",
  address: "",
  area: "",
  landmark: "",
  yearsInBusiness: "",
  description: "",
  supplyItems: "",
  accountName: "",
  bankName: "",
  accountNumber: "",
  paymentContact: "",
  schedule: emptySchedule(),
  website: "",
  };
}

export default function VendorSignupPage() {
  const [form, setForm] = useState<ApplicationForm>(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const update = (field: keyof ApplicationForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const updateOpeningHours = (day: string, field: "opening" | "closing", value: string) => {
    setForm((current) => ({ ...current, schedule: { ...current.schedule, [day]: { ...current.schedule[day], [field]: value } } }));
  };

  const toggleOpeningDay = (day: string, available: boolean) => {
    setForm((current) => ({ ...current, schedule: { ...current.schedule, [day]: { ...current.schedule[day], available } } }));
  };

  const submitApplication = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/vendor-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Your application could not be submitted.");
      setSubmitted(true);
      setForm(emptyForm());
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Your application could not be submitted.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f7fbf7] pb-24 text-[#10231b]">
      <header className="border-b border-[#dce9df] bg-white px-5 py-4 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" className="text-xl font-black text-[#073b23]">ChopHub</Link>
          <div className="flex items-center gap-4">
            <Link href="/vendor" className="text-sm font-semibold text-[#176b3d] hover:text-[#073b23]">Vendor sign in</Link>
            <Link href="/" className="text-sm font-semibold text-[#176b3d] hover:text-[#073b23]">Back to shopping</Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="lg:sticky lg:top-8 lg:self-start">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#168346]">Vendor application</p>
          <h1 className="mt-3 max-w-lg text-3xl font-black leading-tight text-[#073b23] sm:text-4xl">Bring your business to ChopHub</h1>
          <p className="mt-4 max-w-md text-base leading-7 text-[#52645a]">Tell us about your business and what you supply. Our team will review your application and contact you about the next steps.</p>
          <div className="mt-8 border-t border-[#dce9df] pt-5 text-sm leading-6 text-[#52645a]">
            <p className="font-semibold text-[#173c2a]">After you apply</p>
            <p className="mt-1">Applications are reviewed by the ChopHub team. Your business won’t appear in the catalog until onboarding is complete.</p>
          </div>
        </section>

        <section className="rounded-xl border border-[#dce9df] bg-white p-5 shadow-sm sm:p-8">
          {submitted ? (
            <div role="status" className="py-10 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#168346]">Application received</p>
              <h2 className="mt-3 text-2xl font-bold text-[#073b23]">Thanks for reaching out.</h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#52645a]">We’ll review your details and contact you using the information you provided.</p>
              <button type="button" onClick={() => setSubmitted(false)} className="mt-6 rounded-lg border border-[#b8d7c0] px-4 py-2 text-sm font-semibold text-[#176b3d] hover:bg-[#f0f8f1]">Submit another application</button>
            </div>
          ) : (
            <form onSubmit={submitApplication} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold text-[#32473a]">Business name
                  <input required maxLength={120} value={form.businessName} onChange={(event) => update("businessName", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" autoComplete="organization" />
                </label>
                <label className="text-sm font-semibold text-[#32473a]">Owner or contact person
                  <input required maxLength={100} value={form.ownerName} onChange={(event) => update("ownerName", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" autoComplete="name" />
                </label>
                <label className="text-sm font-semibold text-[#32473a]">Email
                  <input required type="email" maxLength={254} value={form.email} onChange={(event) => update("email", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" autoComplete="email" />
                </label>
                <label className="text-sm font-semibold text-[#32473a]">Phone
                  <input required type="tel" maxLength={30} value={form.phone} onChange={(event) => update("phone", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" autoComplete="tel" />
                </label>
                <label className="text-sm font-semibold text-[#32473a]">WhatsApp <span className="font-normal text-[#718078]">(optional)</span>
                  <input type="tel" maxLength={30} value={form.whatsapp} onChange={(event) => update("whatsapp", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" />
                </label>
                <label className="text-sm font-semibold text-[#32473a]">Business type
                  <select required value={form.businessType} onChange={(event) => update("businessType", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] bg-white px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15">
                    <option value="">Select a business type</option>
                    {businessTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                </label>
                <label className="text-sm font-semibold text-[#32473a] sm:col-span-2">Business address
                  <input required maxLength={300} value={form.address} onChange={(event) => update("address", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" autoComplete="street-address" />
                </label>
                <label className="text-sm font-semibold text-[#32473a]">Area or neighbourhood
                  <input required maxLength={120} value={form.area} onChange={(event) => update("area", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" />
                </label>
                <label className="text-sm font-semibold text-[#32473a]">Nearest landmark <span className="font-normal text-[#718078]">(optional)</span>
                  <input maxLength={150} value={form.landmark} onChange={(event) => update("landmark", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" />
                </label>
                <label className="text-sm font-semibold text-[#32473a]">Years in business <span className="font-normal text-[#718078]">(optional)</span>
                  <input maxLength={40} value={form.yearsInBusiness} onChange={(event) => update("yearsInBusiness", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" />
                </label>
                <label className="text-sm font-semibold text-[#32473a] sm:col-span-2">What would you like to supply?
                  <textarea rows={3} maxLength={1200} value={form.description} onChange={(event) => update("description", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" />
                </label>
                <label className="text-sm font-semibold text-[#32473a] sm:col-span-2">Products or meals <span className="font-normal text-[#718078]">(optional, one per line)</span>
                  <textarea rows={4} maxLength={2400} value={form.supplyItems} onChange={(event) => update("supplyItems", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" />
                </label>
                <fieldset className="rounded-lg border border-[#cbd9ce] p-4 sm:col-span-2">
                  <legend className="px-1 text-sm font-semibold text-[#32473a]">Opening days and hours</legend>
                  <p className="mb-3 text-xs font-normal text-[#718078]">Select at least one day and set its opening and closing times.</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {openingDays.map((day) => {
                      const hours = form.schedule[day];
                      return (
                        <div key={day} className="rounded-lg bg-[#f7fbf7] p-3">
                          <label className="flex items-center gap-2 text-sm font-semibold text-[#32473a]">
                            <input type="checkbox" checked={hours.available} onChange={(event) => toggleOpeningDay(day, event.target.checked)} />
                            {day}
                          </label>
                          {hours.available && <div className="mt-2 grid grid-cols-2 gap-2">
                            <label className="text-xs font-medium text-[#52645a]">Opens
                              <input required type="time" value={hours.opening} onChange={(event) => updateOpeningHours(day, "opening", event.target.value)} className="mt-1 w-full rounded-md border border-[#cbd9ce] bg-white px-2 py-2 text-sm" />
                            </label>
                            <label className="text-xs font-medium text-[#52645a]">Closes
                              <input required type="time" value={hours.closing} onChange={(event) => updateOpeningHours(day, "closing", event.target.value)} className="mt-1 w-full rounded-md border border-[#cbd9ce] bg-white px-2 py-2 text-sm" />
                            </label>
                          </div>}
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
                <fieldset className="rounded-lg border border-[#cbd9ce] p-4 sm:col-span-2">
                  <legend className="px-1 text-sm font-semibold text-[#32473a]">Payout account details <span className="font-normal text-[#718078]">(optional)</span></legend>
                  <p className="mb-3 text-xs font-normal text-[#718078]">These details are shared with ChopHub admins for onboarding and payout setup.</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-semibold text-[#32473a]">Account name
                      <input maxLength={120} value={form.accountName} onChange={(event) => update("accountName", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" autoComplete="off" />
                    </label>
                    <label className="text-sm font-semibold text-[#32473a]">Bank name
                      <input maxLength={100} value={form.bankName} onChange={(event) => update("bankName", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" autoComplete="off" />
                    </label>
                    <label className="text-sm font-semibold text-[#32473a]">Account number
                      <input inputMode="numeric" maxLength={20} value={form.accountNumber} onChange={(event) => update("accountNumber", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" autoComplete="off" />
                    </label>
                    <label className="text-sm font-semibold text-[#32473a]">Payment contact <span className="font-normal text-[#718078]">(optional)</span>
                      <input maxLength={100} value={form.paymentContact} onChange={(event) => update("paymentContact", event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#cbd9ce] px-3 py-2.5 font-normal outline-none focus:border-[#168346] focus:ring-2 focus:ring-[#168346]/15" autoComplete="off" />
                    </label>
                  </div>
                </fieldset>
              </div>

              <label aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
                Leave this field empty
                <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(event) => update("website", event.target.value)} />
              </label>

              {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
              <button type="submit" disabled={isSubmitting} className="w-full rounded-lg bg-[#07833f] px-5 py-3 text-sm font-bold text-white hover:bg-[#056b34] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
                {isSubmitting ? "Submitting..." : "Submit application"}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}