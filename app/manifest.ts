import type { MetadataRoute } from "next";

const appIcon = "https://files.catbox.moe/01uks6.png";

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
      { src: appIcon, type: "image/png", purpose: "any" }
    ]
  };
}
