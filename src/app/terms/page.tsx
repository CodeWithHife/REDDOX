import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of Service governing church workspaces, staff accounts, and subscriptions on REDDOX.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsOfServicePage() {
  return (
    <main className="min-h-screen bg-[#faf6ee] text-[#2b2015] py-14 px-6">
      <div className="max-w-3xl mx-auto bg-white border border-[#e8d9bf] rounded-2xl p-8 md:p-10 shadow-sm space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-[#efe4cf] pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#8f2942]">
              REDDOX Legal
            </p>
            <h1 className="font-serif text-3xl font-bold text-[#2b2015] mt-1">
              Terms of Service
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
          <h2 className="font-serif text-lg font-bold text-[#2b2015]">1. Acceptance of Terms</h2>
          <p>
            By registering a church workspace, accepting a staff invitation, or using REDDOX, you agree to be bound by these Terms of Service and our{" "}
            <Link href="/privacy" className="text-[#6d2a3c] font-semibold underline">
              Privacy Policy
            </Link>
            . If you act on behalf of a church or ministry organization, you represent that you have authority to bind that organization.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#433524]">
          <h2 className="font-serif text-lg font-bold text-[#2b2015]">2. Church Workspaces &amp; Role Access</h2>
          <p>
            Each church tenant controls its own workspace, staff invitations, member directories, attendance records, giving records, and ministry archives. Administrators are responsible for assigning appropriate roles (such as Usher, Treasurer, Media, Pastor, or General Admin) and revoking access when staff members step down.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#433524]">
          <h2 className="font-serif text-lg font-bold text-[#2b2015]">3. Acceptable Use &amp; Member Consent</h2>
          <p>
            You agree to use REDDOX strictly for lawful ministry administration, pastoral care, event check-in, and financial stewardship. You must obtain appropriate consent from members, guests, and first-time visitors before storing or contacting them with their personal contact details or dates of birth.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#433524]">
          <h2 className="font-serif text-lg font-bold text-[#2b2015]">4. Data Ownership &amp; Exports</h2>
          <p>
            Your church retains full ownership of all records, spreadsheets, sermon files, and church memory entries uploaded to REDDOX. Administrators may export reports at any time from the portal.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#433524]">
          <h2 className="font-serif text-lg font-bold text-[#2b2015]">5. Subscriptions &amp; Billing</h2>
          <p>
            Paid plans are billed in accordance with the selected monthly or annual cycle via verified payment processors. Cancelling a paid subscription takes effect at the end of the current billing period while preserving read-only access and data export capabilities.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#433524]">
          <h2 className="font-serif text-lg font-bold text-[#2b2015]">6. Security &amp; Availability</h2>
          <p>
            You agree not to bypass workspace authentication, share single-use invite links with unauthorized persons, or submit automated spam through public service check-in QR forms.
          </p>
        </section>

        <div className="pt-4 border-t border-[#efe4cf] flex flex-wrap items-center justify-between gap-4 text-xs text-[#75654f]">
          <span>Questions? Visit the Contact page or reach out through your church workspace support channel.</span>
          <Link href="/privacy" className="text-[#6d2a3c] font-semibold hover:underline">
            Read Privacy Policy &rarr;
          </Link>
        </div>
      </div>
    </main>
  );
}
