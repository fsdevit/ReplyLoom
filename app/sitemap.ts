import type { MetadataRoute } from "next";
import { getBlogPosts } from "@/lib/blog";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";
const routes = [
  "",
  "/about",
  "/features",
  "/how-it-works",
  "/industries",
  "/resources",
  "/pricing",
  "/faq",
  "/contact",
  "/privacy",
  "/terms",
  "/cookies",
  "/refunds",
  "/pt",
  "/tools/review-reply-generator",
  "/tools/negative-review-response-templates",
  "/tools/reply-checker",
  "/for/restaurants",
  "/for/dental-clinics",
  "/for/salons",
  "/for/hotels",
  "/for/gyms",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const blogRoutes = [
    { route: "/blog", priority: 0.7 },
    ...getBlogPosts().map((post) => ({ route: `/blog/${post.slug}`, priority: 0.65 })),
  ];
  return [...routes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date("2026-12-02"),
    changeFrequency: route === "" ? "weekly" as const : "monthly" as const,
    priority: route === "" ? 1 : route.startsWith("/for/") ? 0.7 : 0.6,
  })), ...blogRoutes.map(({ route, priority }) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date("2026-12-03"),
    changeFrequency: "monthly" as const,
    priority,
  }))];
}
