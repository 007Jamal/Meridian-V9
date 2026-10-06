import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/services/", "/portfolio/", "/about", "/blog", "/contact", "/privacy", "/terms"],
        disallow: ["/admin", "/admin/", "/portal", "/portal/", "/login", "/login/", "/invite", "/invite/", "/api/", "/auth/"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
