// src/app/checkout/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import "../church-manager.css";
import "../blog/blog.css";
import { PublicSiteFooter, PublicSiteNav } from "../components/PublicChrome";

export const metadata: Metadata = {
  title: "Checkout Temporarily Unavailable",
  description:
    "Self-serve subscription checkout is temporarily disabled while live Paystack verification is being finalized.",
  robots: { index: false, follow: false },
};

export default function CheckoutDisabledPage() {
  return (
    <div className="church-manager-page">
      <PublicSiteNav />
      <main className="w" style={{ paddingTop: "72px", paddingBottom: "96px" }}>
        <div
          className="blog-card"
          style={{
            maxWidth: "620px",
            margin: "0 auto",
            padding: "40px 32px",
            textAlign: "center",
          }}
        >
          <span className="blog-eyebrow">Billing Maintenance</span>
          <h1
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(1.6rem, 3vw, 2.15rem)",
              margin: "0 0 12px",
            }}
          >
            Online Checkout Temporarily Disabled
          </h1>
          <p
            style={{
              color: "var(--mu)",
              lineHeight: 1.65,
              margin: "0 0 28px",
            }}
          >
            Self-serve subscription checkout is temporarily paused while live
            Paystack verification and database billing sync are being finalized.
            New churches continue on a guided 14-day pilot trial.
          </p>
          <div
            style={{
              display: "flex",
              gap: "12px",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <Link href="/dashboard" className="btn r">
              Back to Dashboard
            </Link>
            <Link href="/" className="btn">
              Return Home
            </Link>
          </div>
        </div>
      </main>
      <PublicSiteFooter />
    </div>
  );
}
