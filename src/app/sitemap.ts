import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://sumitmahajan.vercel.app";
  const publishedProjectRoutes: MetadataRoute.Sitemap = projects
    .filter(
      (p) =>
        p.published &&
        (p.status === "flagship" || Boolean(p.links.repo || p.links.demo))
    )
    .map((p) => ({
      url: `${siteUrl}/projects/${p.id}`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    }));

  return [
    {
      url: `${siteUrl}`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/projects`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    ...publishedProjectRoutes,
    {
      url: `${siteUrl}/skip`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];
}
