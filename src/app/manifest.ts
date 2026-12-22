import type { MetadataRoute } from "next";
import { site } from "@/copy/en";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: site.name,
    short_name: "modulo",
    description: site.description,
    start_url: "/",
    display: "standalone",
    background_color: "#f2f3f3",
    theme_color: "#f2f3f3",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
