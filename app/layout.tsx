import type { Metadata, Viewport } from "next";
import "./globals.css";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import InstallPrompt from "@/components/InstallPrompt";
import UpdateNotice from "@/components/UpdateNotice";
import ConnectionToast from "@/components/ConnectionToast";

export const metadata: Metadata = {
  metadataBase: new URL("https://amilcargit-web.vercel.app"),
  title: "Bienvenido a AmilcarGit",
  description: "Bienvenido al espacio digital de AmilcarGit.",
  applicationName: "AMILCARGIT",
  openGraph: {
    title: "Bienvenido a AmilcarGit",
    description: "Ideas, creatividad y tecnología en un solo lugar.",
    url: "https://amilcargit-web.vercel.app",
    siteName: "AMILCARGIT",
    locale: "es_PE",
    type: "website",
    images: [{ url: "https://files.catbox.moe/kfdaqd.jpg", width: 1200, height: 630, alt: "Portada de AmilcarGit" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Bienvenido a AmilcarGit",
    description: "Ideas, creatividad y tecnología en un solo lugar.",
    images: ["https://files.catbox.moe/kfdaqd.jpg"],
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
  return <html lang="es"><body><ServiceWorkerRegister /><InstallPrompt /><UpdateNotice /><ConnectionToast /><audio id="amilcargit-welcome-audio" src="https://www.image2url.com/r2/default/audio/1797692498517-13a7ddad-04dd-49de-87bc-779bedf828b0.mp3" loop preload="auto" />{children}</body></html>;
}
