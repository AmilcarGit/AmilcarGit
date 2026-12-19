import type { Metadata, Viewport } from "next";
import "./globals.css";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";

export const metadata: Metadata = {
  metadataBase: new URL("https://amilcargit.vercel.app"),
  title: "AMILCARGIT — Ideas que se convierten en código",
  description: "Portafolio de AmilcarGit: bots, herramientas digitales e inteligencia artificial experimental.",
  applicationName: "AMILCARGIT",
  openGraph: {
    title: "AMILCARGIT — Ideas que se convierten en código",
    description: "Bots, herramientas digitales e inteligencia artificial experimental.",
    url: "https://amilcargit.vercel.app",
    siteName: "AMILCARGIT",
    locale: "es_PE",
    type: "website",
  },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], shortcut: ["/icon.svg"] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#080b12",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body><ServiceWorkerRegister />{children}</body></html>;
}
