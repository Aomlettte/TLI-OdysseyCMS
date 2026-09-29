import type { Metadata } from "next";
import { Sarabun } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

export const metadata: Metadata = {
  title: "Odyssey Back Office",
  robots: { index: false, follow: false },
};

/* The design system's two faces: Sarabun for reading, DB Ozone X (licensed,
   the same files the site ships) for headings, labels and buttons. */
const sarabun = Sarabun({
  variable: "--font-sarabun",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const dbOzoneX = localFont({
  variable: "--font-db-ozone-x",
  display: "swap",
  src: [
    { path: "./fonts/DBOzoneX-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/DBOzoneX-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/DBOzoneX-Bold.woff2", weight: "700", style: "normal" },
  ],
});

/** data-primary="odyssey": the DS action colour is Odyssey Nebula here (styles/ds/primary-odyssey.css). */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" data-primary="odyssey" className={`${sarabun.variable} ${dbOzoneX.variable}`}>
      <body>{children}</body>
    </html>
  );
}
