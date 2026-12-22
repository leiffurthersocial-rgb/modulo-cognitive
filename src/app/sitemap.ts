import type { MetadataRoute } from "next";
import { activities } from "@/activities/registry";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", ...activities.map((a) => `/activities/${a.id}`), "/progress", "/what-it-trains", "/science", "/settings"];
  return paths.map((path) => ({ url: siteUrl + path }));
}
