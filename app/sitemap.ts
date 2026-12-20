import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Solo las páginas que existen de verdad (antes listaba rutas inexistentes y otro dominio).
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/inicio`, changeFrequency: "weekly", priority: 0.9 },
  ];
}
