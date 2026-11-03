import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import {
  SITE_URL,
  BRAND_NAME_AR,
  BRAND_NAME_EN,
  BRAND_SLOGAN_AR,
} from "@/lib/config/site";
import { SuperAdminBar } from "@/components/layout/SuperAdminBar";
import { WebMcpProvider } from "@/components/agent/WebMcpProvider";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-cairo",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#059669",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${BRAND_NAME_AR} | ${BRAND_SLOGAN_AR}`,
  description:
    "منصة بصحة (Bseha) لحفظ ومتابعة السجلات الصحية ونمو الأطفال للأسرة، ونظام متكامل لإدارة العيادات التخصصية في مصر.",
  manifest: "/manifest.json",
  alternates: {
    canonical: SITE_URL,
    languages: {
      "ar-EG": "/",
      en: "/?lang=en",
    },
  },
  openGraph: {
    title: `${BRAND_NAME_AR} | ${BRAND_SLOGAN_AR}`,
    description:
      "منصة بصحة (Bseha) لحفظ ومتابعة السجلات الصحية ونمو الأطفال للأسرة، ونظام متكامل لإدارة العيادات التخصصية في مصر.",
    url: SITE_URL,
    siteName: BRAND_NAME_AR,
    locale: "ar_EG",
    alternateLocale: ["en_US"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND_NAME_AR} | منصة السجلات والعيادات`,
    description:
      "منصة بصحة (Bseha) لحفظ ومتابعة السجلات الصحية ونمو الأطفال للأسرة، ونظام متكامل لإدارة العيادات التخصصية في مصر.",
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
  verification: {
    google: "0x-Gclobd12rVrtEABXgE0IN4Jpohqpk66VSAPJI4AE",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      "url": SITE_URL,
      "name": BRAND_NAME_AR,
      "inLanguage": "ar-EG",
      "description": BRAND_SLOGAN_AR,
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      "name": BRAND_NAME_EN,
      "alternateName": [
        "بصحة",
        "Bseha",
        "منصة بصحة",
        "بصحة - Bseha",
        "Bseha Health",
      ],
      "url": SITE_URL,
      "logo": {
        "@type": "ImageObject",
        "@id": `${SITE_URL}/#logo`,
        "url": `${SITE_URL}/icon.png`,
        "caption": `${BRAND_NAME_EN} Logo`,
      },
      "image": `${SITE_URL}/icon.png`,
      "contactPoint": [
        {
          "@type": "ContactPoint",
          "contactType": "customer service",
          "email": "support@bseha.cc",
          "availableLanguage": ["Arabic", "English"],
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID
    ?.replace(/^\uFEFF/, "")
    .trim();

  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <head>
        <meta
          name="google-site-verification"
          content="0x-Gclobd12rVrtEABXgE0IN4Jpohqpk66VSAPJI4AE"
        />
        <link
          rel="ai-catalog"
          type="application/json"
          href="/.well-known/ai-catalog.json"
        />
        <link
          rel="oauth-protected-resource"
          type="application/json"
          href="/.well-known/oauth-protected-resource"
        />
        <link
          rel="author-authorization"
          type="text/markdown"
          href="/auth.md"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen font-sans antialiased bg-slate-50 text-slate-900">
        <WebMcpProvider />
        {children}
        <SuperAdminBar />
        <Script
          strategy="lazyOnload"
          src="https://news.google.com/swg/js/v1/publisher.js"
        />
        {gaId && (
          <>
            <Script
              strategy="afterInteractive"
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            />
            <Script
              id="google-analytics"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${gaId}', {
                    page_path: window.location.pathname,
                  });
                `,
              }}
            />
          </>
        )}
      </body>
    </html>
  );
}
