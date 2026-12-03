import type { Metadata, Viewport } from "next";
import { Inter, Fraunces } from "next/font/google";
import { Providers } from "@/components/providers";
import { ServiceWorkerRegister } from "@/components/shared/service-worker-register";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ReplyMosaic: AI Replies for Google Reviews",
    template: "%s | ReplyMosaic",
  },
  description:
    "Answer every Google review in your own tone and language in seconds. Flag angry customers, see trends, and build a better local reputation.",
  applicationName: "ReplyMosaic",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/favicon.ico" }, { url: "/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    siteName: "ReplyMosaic",
    title: "ReplyMosaic: AI Replies for Google Reviews",
    description:
      "Answer every Google review in your own tone and language in seconds. Flag angry customers, see trends, and build a better local reputation.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "ReplyMosaic — Every review answered. In your voice." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ReplyMosaic: AI Replies for Google Reviews",
    description:
      "Answer every Google review in your own tone and language in seconds. Flag angry customers, see trends, and build a better local reputation.",
    images: ["/opengraph-image"],
  },
};

export const viewport: Viewport = {
  themeColor: "#F59E0B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html className={`${inter.variable} ${fraunces.variable}`} lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <Providers>
          <a className="skip-link" href="#main-content">Skip to content</a>
          {children}
          <ServiceWorkerRegister />
        </Providers>
      </body>
    </html>
  );
}
