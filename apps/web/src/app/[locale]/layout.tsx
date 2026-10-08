import type { Metadata } from "next";
import { Sarabun } from "next/font/google";
import localFont from "next/font/local";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { REVEAL_BOOT } from "@odyssey/ui/reveal-boot";
import { RevealObserver } from "@odyssey/ui/motion";
import { brandAttribute } from "@odyssey/ui";
import { BRAND_MODE } from "@/config/brand";
import { LOCALES, toLocale } from "@/i18n";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import "../globals.css";

const sarabun = Sarabun({
  variable: "--font-sarabun",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* DB Ozone X — licensed display face (headings, labels, buttons). */
const dbOzoneX = localFont({
  variable: "--font-db-ozone-x",
  display: "swap",
  src: [
    { path: "../fonts/DBOzoneX-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/DBOzoneX-Medium.woff2", weight: "500", style: "normal" },
    { path: "../fonts/DBOzoneX-Bold.woff2", weight: "700", style: "normal" },
  ],
});

/** Where the site is served — makes canonical and og:image URLs absolute. */
const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";

// One prerendered copy of every page per language; proxy.ts picks which.
export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: "Odyssey — Feel the shift, live the change",
      template: "%s | Odyssey",
    },
    description: "We empower people to experiment, innovate, and turn possibilities into real impact.",
    openGraph: { type: "website", siteName: "Odyssey", locale: locale === "en" ? "en_US" : "th_TH" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const locale = toLocale((await params).locale);
  return (
    <html lang={locale} {...brandAttribute(BRAND_MODE)} className={`${sarabun.variable} ${dbOzoneX.variable}`} suppressHydrationWarning>
      <head>
        {/* Before the first paint, so revealed-on-scroll content never flashes (RevealObserver). */}
        <script dangerouslySetInnerHTML={{ __html: REVEAL_BOOT }} />
      </head>
      <body id="top" className="flex min-h-dvh flex-col">
        <LocaleProvider locale={locale}>
          <RevealObserver />
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter locale={locale} />
        </LocaleProvider>
      </body>
    </html>
  );
}
