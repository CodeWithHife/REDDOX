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
  const canonicalUrl = `${siteUrl}/blog/${post.slug}`;

  return {
    title: post.title,
    description: post.metaDescription,
    keywords: post.keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "article",
      locale: "en_NG",
      url: canonicalUrl,
      siteName: "REDDOX",
      title: post.title,
      description: post.metaDescription,
      publishedTime: post.publishedAt,
      authors: [post.author],
      images: [
        {
          url: `${siteUrl}/reddox-logo.png`,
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
      images: [`${siteUrl}/reddox-logo.png`],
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
    "@type": "BlogPosting",
    headline: post.title,
    description: post.metaDescription,
    url: articleUrl,
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    articleSection: post.category,
    keywords: post.keywords.join(", "),
    author: {
      "@type": "Organization",
      name: post.author,
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "REDDOX",
      url: siteUrl,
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
            <h2>{post.ctaTitle}</h2>
            <p>{post.ctaDescription}</p>
            <div className="blog-cta-actions">
              <a href="https://reddox.app" className="blog-cta-btn">
                <span>{post.ctaLabel}</span>
                <span aria-hidden="true">&rarr;</span>
              </a>
              <Link href="/auth#signup" className="blog-cta-btn-ghost">
                Start Free Sign Up
              </Link>
            </div>
          </div>
        </article>

        {otherArticles.length > 0 ? (
          <section className="blog-more-section" aria-label="More articles">
            <h2 className="blog-more-heading">More from the REDDOX Blog</h2>
            <div className="blog-more-grid">
              {otherArticles.map((other) => (
                <Link
                  key={other.slug}
                  href={`/blog/${other.slug}`}
                  className="blog-card blog-more-card"
                >
                  <div className="blog-card-body">
                    <div className="blog-meta-row">
                      <span className="blog-cat-pill">{other.category}</span>
                      <span>{other.readingTime}</span>
                    </div>
                    <h3>{other.title}</h3>
                    <p>{other.metaDescription}</p>
                  </div>
                  <div className="blog-card-foot">
                    <span className="blog-read-more">
                      Read article <span aria-hidden="true">&rarr;</span>
                    </span>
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
