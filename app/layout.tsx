import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";
import { PrefsProvider } from "@/lib/prefs";
import { LibraryProvider } from "@/lib/library";
import { ToastProvider } from "@/components/ui/primitives";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BottomNav } from "@/components/bottom-nav";
import { getSearchDocs, catalogMeta } from "@/lib/data";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sora = Sora({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Paimon Web Manhwa — read manhwa in a reader that stays out of the way",
    template: "%s · Paimon Web Manhwa",
  },
  description:
    "Dark-first manhwa reader: long-strip webtoon scrolling, paged modes, per-chapter resume, offline-friendly library and progress tracking. Demo catalogue — bring your own image host.",
  applicationName: "Paimon Web Manhwa",
  keywords: ["manhwa", "webtoon", "reader", "manga", "long strip", "dark mode"],
  authors: [{ name: "paimonchan", url: "https://github.com/paimonchan" }],
  openGraph: {
    title: "Paimon Web Manhwa",
    description:
      "Dark-first manhwa reader: long-strip webtoon scrolling, paged modes, per-chapter resume, library and progress tracking.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0e",
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/**
 * Applied before first paint: reads the stored preferences and puts the theme
 * class + accent on <html>, so a dark-mode reader never sees a light flash.
 */
const BOOT_SCRIPT = `(function(){try{
var raw=localStorage.getItem('pwm:prefs:v1');if(!raw)return;var p=JSON.parse(raw)||{};
var r=document.documentElement;
if(p.theme==='light')r.classList.add('light');
if(p.accent)r.style.setProperty('--accent',p.accent);
var bg=(p.reader||{}).background;var m={black:'#05050a',charcoal:'#1c1c22',sepia:'#211a12',white:'#d9d9e0'};
if(bg&&m[bg])r.style.setProperty('--reader-bg',m[bg]);
}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const docs = getSearchDocs();

  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <PrefsProvider>
          <LibraryProvider>
            <ToastProvider>
              <a
                href="#main"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-ink"
              >
                Skip to content
              </a>
              <SiteHeader docs={docs} />
              <main id="main" className="mx-auto w-full max-w-[1400px] px-4 pb-24 sm:px-6 lg:pb-16">
                {children}
              </main>
              <SiteFooter count={catalogMeta.count} generatedAt={catalogMeta.generatedAt} />
              <BottomNav />
            </ToastProvider>
          </LibraryProvider>
        </PrefsProvider>
      </body>
    </html>
  );
}
