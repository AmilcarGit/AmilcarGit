import type { Metadata, Viewport } from "next";
import "./globals.css";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import InstallPrompt from "@/components/InstallPrompt";
import UpdateNotice from "@/components/UpdateNotice";
import ConnectionToast from "@/components/ConnectionToast";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL, SOCIAL_LINKS } from "@/lib/site";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME, description: SITE_DESCRIPTION, inLanguage: "es-PE", publisher: { "@id": `${SITE_URL}/#person` } },
    { "@type": "Person", "@id": `${SITE_URL}/#person`, name: SITE_NAME, alternateName: "Amilkargit", url: SITE_URL, sameAs: SOCIAL_LINKS, address: { "@type": "PostalAddress", addressCountry: "PE" }, knowsAbout: ["Bots de WhatsApp", "Node.js", "Next.js", "Herramientas web", "Inteligencia artificial"] },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://amilcargit-web.vercel.app"),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: "AMILCARGIT",
  keywords: ["AmilcarGit", "Amilkargit", "YuiBot-MD", "bot de WhatsApp", "bot WhatsApp Perú", "herramientas web", "proyectos Node.js"],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  alternates: { canonical: SITE_URL },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "https://amilcargit-web.vercel.app",
    siteName: "AMILCARGIT",
    locale: "es_PE",
    type: "website",
    images: [{ url: "https://files.catbox.moe/j5b33v.png", width: 1200, height: 630, alt: "Portada de AmilcarGit" }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["https://files.catbox.moe/j5b33v.png"],
  },
  icons: { icon: [{ url: "https://files.catbox.moe/01uks6.png", type: "image/png" }], shortcut: ["https://files.catbox.moe/01uks6.png"], apple: [{ url: "https://files.catbox.moe/01uks6.png", type: "image/png" }] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#080c16",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><head><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" /><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Manrope:wght@400;500;600;700;800&display=swap" /></head><body><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} /><ServiceWorkerRegister /><InstallPrompt /><UpdateNotice /><ConnectionToast /><audio id="amilcargit-welcome-audio" src="https://www.image2url.com/r2/default/audio/1797692498517-13a7ddad-04dd-49de-87bc-779bedf828b0.mp3" loop preload="metadata" />{children}</body></html>;
}
