import type { Metadata } from "next";
import ChurchManagerLanding from "./components/ChurchManagerLanding";
import { getSiteUrl } from "@/lib/blog";

const siteUrl = getSiteUrl();
const pageTitle = "REDDOX — Church Management Software for Nigerian Churches";
const pageDescription =
  "All-in-one church management software for Nigerian churches: live multi-zone Sunday attendance headcounts, QR check-in, 5-day WhatsApp first-timer follow-up, tithes and offerings tracking, and ministry team workspaces.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: `${siteUrl}/`,
    siteName: "REDDOX",
    title: pageTitle,
    description: pageDescription,
    images: [
      {
        url: "/reddox-logo.png",
        width: 1200,
        height: 630,
        alt: pageTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: ["/reddox-logo.png"],
  },
};

const softwareApplicationSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "REDDOX",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: siteUrl,
  description: pageDescription,
  areaServed: {
    "@type": "Country",
    name: "Nigeria",
  },
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "NGN",
    description: "Free starter workspace for churches with scalable Growth and Pro plans",
  },
  featureList: [
    "Multi-zone live Sunday attendance headcount counter",
    "Contactless QR code entrance check-in",
    "5-day WhatsApp first-timer follow-up tracking",
    "Tithes, offerings, and expense accounting",
    "Role-based access for pastors, ushers, treasurers, and ministry leaders",
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(softwareApplicationSchema),
        }}
      />
      <ChurchManagerLanding />
    </>
  );
}
