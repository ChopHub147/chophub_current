export default async function AgentVerificationPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const verified = status === "verified";
  const unavailable = status === "unavailable";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f7f1] px-4 py-10 text-slate-900">
      <section className="w-full max-w-md border border-emerald-100 bg-white p-7 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">ChopHub · Operations</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">
          {verified ? "Email verified" : unavailable ? "Verification unavailable" : "Verification link invalid"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {verified
            ? "Your email is verified. Your account will be available after an administrator approves it."
            : unavailable
              ? "We could not verify your email right now. Please try the link again later."
              : "This verification link is invalid, expired, or has already been used. Sign up again to request a fresh link."}
        </p>
        <a href="/agent" className="mt-6 inline-flex min-h-11 items-center bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800">
          Go to staff sign in
        </a>
      </section>
    </main>
  );
}
