import type { Metadata } from "next";
import { site } from "@/copy/en";

export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: site.name, url: path, title, description, images: { url: "/social.png", width: 1200, height: 630, alt: site.name } },
    twitter: { card: "summary_large_image" },
  };
}
