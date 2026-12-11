import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { SITE } from "@/lib/site";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${SITE.product} — ${SITE.tagline}`, template: `%s · ${SITE.product}` },
  description:
    "Secrétariat téléphonique IA, prise de RDV en ligne, rappels anti-lapins, devis en ligne et relances automatiques, avis Google : le cabinet dentaire qui tourne tout seul.",
  openGraph: {
    title: `${SITE.product} — ${SITE.tagline}`,
    description: "Le parcours patient automatisé, de l'appel au devis signé. Démo interactive.",
    locale: "fr_FR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1f2a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={jakarta.variable}>
      <body className="min-h-dvh font-sans antialiased">
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
