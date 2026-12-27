import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AV Films — Photography, Videography & Creative Production in Pune",
    template: "%s | AV Films",
  },
  description:
    "Commercial advertisements, product shoots, social media content, weddings, events, and architectural films crafted by AV Films in Pimpri, Pune, Maharashtra.",
  manifest: "/manifest.json",
  openGraph: {
    title: "AV Films — Photography, Videography & Creative Production in Pune",
    description:
      "From business advertisements and product shoots to social media content, weddings and events, AV Films creates professional visuals tailored to your story.",
    locale: "en_IN",
    type: "website",
    siteName: "AV Films",
  },
};

export const viewport: Viewport = {
  themeColor: "#F7F4EE",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen bg-paper text-ink">{children}</body>
    </html>
  );
}
