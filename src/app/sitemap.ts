import type { MetadataRoute } from "next";
import { getPublicVideos } from "@/lib/video-store";
import { getSiteBase } from "@/lib/site-url";

// Cached rather than re-queried on every crawler hit. The catalog is read with
// an explicit bound so a large library cannot turn this route into a full scan.
export const revalidate = 3600;

// Google accepts 50,000 URLs / 50 MB per sitemap file. Stay well under both so
// a single response stays cheap, and tell crawlers where the rest lives.
const SITEMAP_PAGE_SIZE = 5000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await getSiteBase();
  const pages = ["", "/browse", "/trending", "/about", "/creator/veltrio", "/privacy", "/terms", "/dmca", "/contact"];
  let catalog: Awaited<ReturnType<typeof getPublicVideos>> = [];
  try {
    catalog = await getPublicVideos({ limit: SITEMAP_PAGE_SIZE });
  } catch {
    // A database blip should not make robots.txt/sitemap.xml return a 500.
    catalog = [];
  }
  return [
    ...pages.map((path) => ({
      url: `${base}${path}`,
      lastModified: new Date(),
      changeFrequency: path === "" ? ("hourly" as const) : ("weekly" as const),
      priority: path === "" ? 1 : 0.6,
    })),
    ...catalog.map((video) => ({
      url: `${base}/video/${video.slug}`,
      lastModified: new Date(video.publishedAt),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
