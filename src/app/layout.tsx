import type { Metadata, Viewport } from "next";
import "./globals.css";
// Self-hosted fonts via @fontsource (no runtime request to Google Fonts — better
// privacy, reliability and LCP). The CSS variables below mirror the original
// next/font/google variable names so globals.css / tailwind config keep working.
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/playfair-display/800.css";
import "@fontsource/geist-mono/400.css";
import { Toaster } from "@/components/ui/toaster";

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  // Accessibility: never disable user pinch-zoom (WCAG 1.4.4).
};

export const metadata: Metadata = {
  title: {
    default: "Bab-ul-Fatah - Premium Islamic E-Commerce",
    template: "%s | Bab-ul-Fatah",
  },
  description:
    "Discover premium Islamic books, literature, and products at Bab-ul-Fatah. Curated collection of Urdu, Arabic, and English Islamic resources with worldwide shipping.",
  keywords: [
    "Islamic books",
    "Urdu literature",
    "Arabic books",
    "Islamic e-commerce",
    "Bab-ul-Fatah",
    "Islamic products",
    "Quran",
    "Hadith",
    "Islamic education",
  ],
  authors: [{ name: "Bab-ul-Fatah" }],
  icons: {
    icon: "/logo.png",
  },
  openGraph: {
    title: "Bab-ul-Fatah - Premium Islamic E-Commerce",
    description:
      "Discover premium Islamic books, literature, and products with worldwide shipping.",
    type: "website",
    locale: "en_US",
    siteName: "Bab-ul-Fatah",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bab-ul-Fatah - Premium Islamic E-Commerce",
    description:
      "Discover premium Islamic books, literature, and products with worldwide shipping.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    title: "Bab-ul-Fatah",
    statusBarStyle: "black-translucent",
    capable: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Self-hosted font CSS variables (mirror next/font variable names). */}
        <style
          dangerouslySetInnerHTML={{
            __html:
              ":root{--font-inter:'Inter',ui-sans-serif,system-ui,sans-serif;--font-playfair:'Playfair Display',Georgia,'Times New Roman',serif;--font-geist-mono:'Geist Mono',ui-monospace,monospace;}",
          }}
        />
        {/* Add js-ready class to enable scroll animations only when JS is active */}
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.add('js-ready')`,
          }}
        />
      </head>
      <body className="font-sans antialiased bg-white text-neutral-900 min-h-screen relative">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
