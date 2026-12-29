import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How REDDOX collects, isolates, protects, and manages church workspace, staff, member, visitor, and attendance data.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#faf6ee] text-[#2b2015] py-14 px-6">
      <div className="max-w-3xl mx-auto bg-white border border-[#e8d9bf] rounded-2xl p-8 md:p-10 shadow-sm space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-[#efe4cf] pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#8f2942]">
              REDDOX Privacy
            </p>
            <h1 className="font-serif text-3xl font-bold text-[#2b2015] mt-1">
              Privacy Policy
            </h1>
            <p className="text-xs text-[#75654f] mt-1">
              Effective Date: December 2026
            </p>
          </div>
          <Link
            href="/auth"
            className="text-sm font-semibold text-[#6d2a3c] hover:underline"
          >
            &larr; Back to REDDOX
          </Link>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-[#433524]">
          <h2 className="font-serif text-lg font-bold text-[#2b2015]">1. Information We Collect</h2>
          <p>
            REDDOX collects account credentials and church profile details (name, email, phone number, church workspace name, and role assignments), plus ministry operational data entered by your authorized team such as member directories, service attendance counts, first-time visitor check-ins, tithe/offering logs, sermon media, and leadership handover notes.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#433524]">
          <h2 className="font-serif text-lg font-bold text-[#2b2015]">2. Strict Multi-Tenant Isolation</h2>
          <p>
            Every church workspace on REDDOX is isolated by church ID using authenticated session verification and Supabase Row-Level Security (RLS). Staff accounts only receive access to the modules permitted for their assigned role (for example, Ushers cannot access confidential church finances).
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#433524]">
          <h2 className="font-serif text-lg font-bold text-[#2b2015]">3. How We Use Information</h2>
          <p>
            We use stored information solely to power your church’s operations: authenticating staff sign-ins and password resets, generating attendance headcounts and pastoral reports, coordinating visitor follow-ups, and maintaining church leadership continuity. We do not sell member or church data to third parties.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#433524]">
          <h2 className="font-serif text-lg font-bold text-[#2b2015]">4. Public QR Check-In Privacy</h2>
          <p>
            Public service QR check-in pages do not expose your church’s member directory to unauthenticated visitors. First-time visitor submissions are saved directly to your church’s follow-up queue for authorized ministry care.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#433524]">
          <h2 className="font-serif text-lg font-bold text-[#2b2015]">5. Security &amp; Data Retention</h2>
          <p>
            All traffic is encrypted in transit over HTTPS, authentication tokens are managed securely through Supabase Auth, and single-use cryptographic invite tokens protect team onboarding. Administrators may update or remove member, visitor, staff, and financial entries directly inside the portal.
          </p>
        </section>

        <div className="pt-4 border-t border-[#efe4cf] flex flex-wrap items-center justify-between gap-4 text-xs text-[#75654f]">
          <span>By using REDDOX, you acknowledge this Privacy Policy alongside our Terms of Service.</span>
          <Link href="/terms" className="text-[#6d2a3c] font-semibold hover:underline">
            Read Terms of Service &rarr;
          </Link>
        </div>
      </div>
    </main>
  );
}
