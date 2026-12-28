import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../../church-manager.css";
import "../blog.css";
import {
  BLOG_ARTICLES,
  getBlogArticleBySlug,
  getSiteUrl,
  type BlogBlock,
} from "@/lib/blog";
import { PublicSiteFooter, PublicSiteNav } from "../../components/PublicChrome";

type BlogPostPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return BLOG_ARTICLES.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogArticleBySlug(slug);

  if (!post) {
    return {
      title: "Article Not Found",
    };
  }

  const siteUrl = getSiteUrl();
  const canonicalPath = `/blog/${post.slug}`;

  return {
    title: post.title,
    description: post.metaDescription,
    keywords: post.keywords,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "article",
      locale: "en_NG",
      url: `${siteUrl}${canonicalPath}`,
      siteName: "REDDOX",
      title: post.title,
      description: post.metaDescription,
      publishedTime: post.publishedAt,
      authors: [post.author],
      images: [
        {
          url: "/reddox-logo.png",
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.metaDescription,
      images: ["/reddox-logo.png"],
    },
  };
}

function renderBlock(block: BlogBlock, index: number) {
  if (block.type === "h2") {
    return <h2 key={index}>{block.text}</h2>;
  }
  if (block.type === "h3") {
    return <h3 key={index}>{block.text}</h3>;
  }
  if (block.type === "ul") {
    return (
      <ul key={index}>
        {block.items.map((item, idx) => (
          <li key={idx}>
            {item.label ? <strong>{item.label}: </strong> : null}
            {item.text}
          </li>
        ))}
      </ul>
    );
  }
  if (block.type === "ol") {
    return (
      <ol key={index}>
        {block.items.map((item, idx) => (
          <li key={idx}>
            {item.label ? <strong>{item.label}: </strong> : null}
            {item.text}
          </li>
        ))}
      </ol>
    );
  }
  return <p key={index}>{block.text}</p>;
}

export default async function BlogArticlePage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getBlogArticleBySlug(slug);

  if (!post) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const articleUrl = `${siteUrl}/blog/${post.slug}`;

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.metaDescription,
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    author: {
      "@type": "Organization",
      name: post.author,
    },
    publisher: {
      "@type": "Organization",
      name: "REDDOX",
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/logo.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    image: `${siteUrl}/reddox-logo.png`,
  };

  const otherArticles = BLOG_ARTICLES.filter((a) => a.slug !== post.slug);

  return (
    <div className="church-manager-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleSchema),
        }}
      />

      <PublicSiteNav />

      <main className="blog-article-wrap">
        <Link href="/blog" className="blog-breadcrumb">
          <span aria-hidden="true">&larr;</span>
          <span>Back to REDDOX Blog</span>
        </Link>

        <article className="blog-article-card">
          <div className="blog-meta-row">
            <span className="blog-cat-pill">{post.category}</span>
            <time dateTime={post.publishedAt}>{post.publishedLabel}</time>
            <span>&middot;</span>
            <span>{post.readingTime}</span>
            <span>&middot;</span>
            <span>{post.author}</span>
          </div>

          <h1 className="blog-article-title">{post.title}</h1>
          <p className="blog-article-lead">{post.metaDescription}</p>

          <div className="blog-prose">
            {post.blocks.map((block, index) => renderBlock(block, index))}
          </div>

          <div className="blog-cta-box">
            <h2>Start using REDDOX in your church today</h2>
            <p>
              Set up your church workspace in under two minutes—track multi-zone
              Sunday attendance, QR check-ins, and 5-day WhatsApp visitor
              follow-up from any phone.
            </p>
            <Link href="/auth#signup" className="blog-cta-btn">
              Create Your Free Church Account
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </article>

        {otherArticles.length > 0 ? (
          <section style={{ marginTop: "36px" }} aria-label="More articles">
            <h2
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "22px",
                margin: "0 0 14px",
                color: "var(--tx)",
              }}
            >
              More from the REDDOX Blog
            </h2>
            <div style={{ display: "grid", gap: "16px" }}>
              {otherArticles.map((other) => (
                <Link
                  key={other.slug}
                  href={`/blog/${other.slug}`}
                  className="blog-card"
                  style={{ padding: "20px 22px" }}
                >
                  <div>
                    <span className="blog-cat-pill">{other.category}</span>
                    <h3
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: "20px",
                        margin: "10px 0 6px",
                        color: "var(--tx)",
                      }}
                    >
                      {other.title}
                    </h3>
                    <p style={{ fontSize: "14.5px" }}>{other.metaDescription}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <PublicSiteFooter />
    </div>
  );
}
