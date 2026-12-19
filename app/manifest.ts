import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "AMILCARGIT · Digital Universe",
    short_name: "AMILCARGIT",
    description: "Portafolio, proyectos y laboratorio experimental de AmilcarGit.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#080912",
    theme_color: "#080912",
    lang: "es",
    prefer_related_applications: false,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "192x192", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "512x512", type: "image/svg+xml", purpose: "any" }
    ]
  };
}
