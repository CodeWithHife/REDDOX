import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/blog";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/blog"],
      disallow: ["/dashboard", "/portal", "/api", "/onboarding"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
