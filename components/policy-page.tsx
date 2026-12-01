import Link from "next/link";

export type PolicySection = {
  title: string;
  paragraphs: string[];
  bullets?: string[];
};

export default function PolicyPage({
  title,
  summary,
  effectiveDate = "10 November 2026",
  sections,
}: {
  title: string;
  summary: string;
  effectiveDate?: string;
  sections: PolicySection[];
}) {
  return (
    <main className="min-h-screen bg-[#eef5ef] px-5 py-10 text-[#10231b] sm:px-8 sm:py-16">
      <article className="mx-auto max-w-3xl rounded-[2rem] border border-black/5 bg-white px-6 py-7 shadow-[0_24px_70px_rgba(7,59,35,0.12)] sm:px-12 sm:py-10">
        <Link href="/" className="text-sm font-bold text-[#07833f] hover:underline">
          ← Back to ChopHub
        </Link>
        <header className="mt-8 border-b border-black/10 pb-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#07833f]">ChopHub</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight">{title}</h1>
          <p className="mt-4 text-lg leading-7 text-[#53625d]">{summary}</p>
          <p className="mt-4 text-xs text-[#718078]">Effective date: {effectiveDate}</p>
        </header>
        <div className="space-y-8 py-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-xl font-black text-[#073b23]">{section.title}</h2>
              <div className="mt-3 space-y-3 text-sm leading-7 text-[#384a43]">
                {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                {section.bullets && (
                  <ul className="list-disc space-y-2 pl-5">
                    {section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </div>
        <div className="border-t border-black/10 pt-6 text-sm text-[#53625d]">
          Questions about these policies? Contact <a className="font-semibold text-[#07833f] hover:underline" href="mailto:support@chophub.ng">support@chophub.ng</a>.
        </div>
      </article>
    </main>
  );
}
