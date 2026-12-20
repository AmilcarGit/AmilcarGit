import type { Metadata } from "next";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Inicio: proyectos, YuiBot-MD y redes de AmilcarGit",
  description: SITE_DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/inicio` },
};

export default function InicioLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
