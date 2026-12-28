import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "./components/Navbar";
import { AuthProvider } from "@/context/AuthContext";
import { Analytics } from "@vercel/analytics/next";
import { getSiteUrl } from "@/lib/blog";

const siteUrl = getSiteUrl();
const defaultTitle = "REDDOX — Church Management Software for Nigerian Churches";
const defaultDescription =
  "REDDOX is church management software built for Nigerian churches. Track Sunday attendance with multi-zone live headcounts and QR check-in, retain first-timers via WhatsApp follow-up, and manage tithes, offerings, and ministry teams in one calm workspace.";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: "%s | REDDOX",
  },
  description: defaultDescription,
  keywords: [
    "church management software Nigeria",
    "church attendance software Nigeria",
    "Nigerian church admin portal",
    "QR church check-in",
    "first-timer follow-up WhatsApp church",
    "church tithe and offering tracking Nigeria",
    "REDDOX",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: siteUrl,
    siteName: "REDDOX",
    title: defaultTitle,
    description: defaultDescription,
    images: [
      {
        url: "/reddox-logo.png",
        width: 1200,
        height: 630,
        alt: "REDDOX — Church Management Software for Nigerian Churches",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: ["/reddox-logo.png"],
  },
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;1,600&family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#0B1E3D] text-white">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
        </AuthProvider>
        <Analytics />
      </body>
    </html>
  );
}
