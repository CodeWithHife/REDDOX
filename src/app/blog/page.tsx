import type { Metadata } from "next";
import Link from "next/link";
import "../church-manager.css";
import "./blog.css";
import { BLOG_ARTICLES, getSiteUrl } from "@/lib/blog";
import { PublicSiteFooter, PublicSiteNav } from "../components/PublicChrome";

const siteUrl = getSiteUrl();
const blogTitle = "Blog — Church Operations & Growth Guides for Nigerian Churches";
const blogDescription =
  "Practical guides for Nigerian pastors, church administrators, and ushers on Sunday attendance tracking, multi-zone headcounts, QR check-in, and first-timer WhatsApp follow-up.";

export const metadata: Metadata = {
  title: blogTitle,
  description: blogDescription,
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: `${siteUrl}/blog`,
    siteName: "REDDOX",
    title: `${blogTitle} | REDDOX`,
    description: blogDescription,
    images: [
      {
        url: "/reddox-logo.png",
        width: 1200,
        height: 630,
        alt: "REDDOX Blog",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${blogTitle} | REDDOX`,
    description: blogDescription,
    images: ["/reddox-logo.png"],
  },
};

export default function BlogIndexPage() {
  return (
    <div className="church-manager-page">
      <PublicSiteNav />

      <header className="blog-hero">
        <div className="w">
          <span className="blog-eyebrow">REDDOX Ministry Playbook</span>
          <h1>Practical guides for growing Nigerian churches</h1>
          <p>
            Field-tested workflows for Sunday headcount accuracy, contactless QR
            check-in, and retaining first-time visitors across Lagos, Abeokuta,
            Abuja, Port Harcourt, and beyond.
          </p>
        </div>
      </header>

      <main className="w">
        <section className="blog-grid" aria-label="Blog articles">
          {BLOG_ARTICLES.map((post) => (
            <article key={post.slug} className="blog-card">
              <div>
                <div className="blog-meta-row">
                  <span className="blog-cat-pill">{post.category}</span>
                  <span>{post.publishedLabel}</span>
                  <span>&middot;</span>
                  <span>{post.readingTime}</span>
                </div>
                <h2>
                  <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                </h2>
                <p>{post.metaDescription}</p>
              </div>

              <div>
                <Link href={`/blog/${post.slug}`} className="blog-read-more">
                  Read article
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </article>
          ))}
        </section>

        <section style={{ paddingBottom: "72px" }}>
          <div className="cta2">
            <h2>Ready to bring clarity to your church operations?</h2>
            <p>
              Launch your free REDDOX church workspace in minutes with live
              multi-zone attendance, QR check-in, and 5-day WhatsApp follow-up.
            </p>
            <div className="hb">
              <Link href="/auth#signup" className="btn r big">
                Create Free Church Account
                <svg viewBox="0 0 24 24">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              <Link href="/auth#signin" className="btn big">
                Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicSiteFooter />
    </div>
  );
}
