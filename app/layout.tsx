import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/seo";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Custom Software & Digital Solutions | Meridian Solutions",
    template: "%s | Meridian Solutions",
  },
  description:
    "Meridian Solutions builds custom software, SaaS products, MVPs, ecommerce platforms and websites for businesses and teams.",
  applicationName: "Meridian Solutions",
  authors: [{ name: "Meridian Solutions" }],
  creator: "Meridian Solutions",
  publisher: "Meridian Solutions",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: "Meridian Solutions",
    title: "Custom Software & Digital Solutions | Meridian Solutions",
    description:
      "Meridian Solutions builds custom software, SaaS products, MVPs, ecommerce platforms and websites for businesses and teams.",
    url: SITE_URL,
    locale: "en_GB",
  },
  twitter: {
    card: "summary_large_image",
    title: "Custom Software & Digital Solutions | Meridian Solutions",
    description:
      "Meridian Solutions builds custom software, SaaS products, MVPs, ecommerce platforms and websites for businesses and teams.",
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F7FB" },
    { media: "(prefers-color-scheme: dark)", color: "#071638" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${instrumentSerif.variable} ${inter.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": `${SITE_URL}/#organization`,
                  name: "Meridian Solutions",
                  url: SITE_URL,
                  description: "Custom software and digital solutions for businesses and teams.",
                },
                {
                  "@type": "WebSite",
                  "@id": `${SITE_URL}/#website`,
                  name: "Meridian Solutions",
                  url: SITE_URL,
                  publisher: { "@id": `${SITE_URL}/#organization` },
                },
              ],
            }),
          }}
        />
      </head>
      <body className="font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
