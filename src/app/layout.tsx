/**
 * app/layout.tsx — root layout (shared by ALL routes).
 *
 * This is the single root layout for the whole app: both the localized public
 * routes (under [locale]/) and the non-localized routes (/app dashboard,
 * /admin, /api) render inside this shell. It owns <html> and <body>.
 *
 * <html lang="en">:
 *   Next.js only allows the lang attribute to be set on the root layout. Since
 *   this layout is shared with non-localized routes (the dashboard), we can't
 *   make it dynamic per-locale here. The localized content under [locale]/ is
 *   still fully translated via next-intl (NextIntlClientProvider in the
 *   [locale] layout); only the document-level lang attribute reflects the
 *   shell default. When the dashboard moves under [locale] in a later phase,
 *   lang will become dynamic.
 *
 * AppKit is loaded dynamically ONLY in /app/* routes (where wallet is needed).
 * The root layout stays clean to avoid chunk corruption from Lit web components.
 *
 * Fonts: the design uses the native system stack directly (no next/font/google).
 * On Apple devices that's SF Pro (the canonical iOS face this design targets);
 * on Windows/Android it's Segoe UI / Roboto. This avoids every build-time
 * network call to fonts.googleapis.com, so dev/build never stall or warn on
 * offline/restricted networks. The stack is defined in globals.css
 * (--font-sans and --font-display).
 */
import type { Metadata, Viewport } from 'next';
import '../styles/globals.css';
import '../styles/responsive.css';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { Toaster } from '@/components/ui/toaster';
import { SITE, landingJsonLd, tokenJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: 'OKN Token', // overridden per-locale in [locale]/layout.tsx
    template: `%s | ${SITE.name}`,
  },
  applicationName: SITE.name,
  manifest: '/site.webmanifest',
  authors: [{ name: SITE.name }],
  creator: SITE.name,
  publisher: SITE.name,
  icons: {
    icon: [
      { url: '/OKN.svg', type: 'image/svg+xml' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  twitter: {
    card: 'summary_large_image',
    site: SITE.twitter,
    creator: SITE.twitter,
    images: ['/OKN.png'],
  },
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  formatDetection: {
    telephone: false,
    date: false,
    address: false,
    email: false,
  },
  category: 'technology',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: SITE.themeColor,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the marketing theme no-flash script adds the
    // `dark` class to <html> before React hydrates (same pattern as
    // next-themes); React must not warn about that intentional mutation.
    <html lang="en" data-theme="light" className="light" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('okn_theme_v2')||localStorage.getItem('okn-theme-v2:app')||'light';if(t!=='dark'&&t!=='light')t='light';document.documentElement.setAttribute('data-theme',t);if(t==='dark'){document.documentElement.classList.add('dark');document.documentElement.classList.remove('light');}else{document.documentElement.classList.remove('dark');document.documentElement.classList.add('light');}}catch(e){}})();`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){if(typeof window==='undefined')return;var K='okn_head_chunk_retry_v1';function recover(){try{var now=Date.now();var raw=sessionStorage.getItem(K);var s=raw?JSON.parse(raw):{c:0,t:0};if(!s||typeof s.t!=='number'||now-s.t>30000){s={c:0,t:now};}if(s.c>=2)return;s.c+=1;s.t=now;sessionStorage.setItem(K,JSON.stringify(s));window.location.reload();}catch(e){try{window.location.reload();}catch(_){}}}function isChunkErr(x){if(!x)return false;var n=x.name||'';var m=typeof x==='string'?x:(x.message||'');return n==='ChunkLoadError'||m.indexOf('ChunkLoadError')!==-1||m.indexOf('Loading chunk')!==-1||m.indexOf('app-pages-internals')!==-1;}window.addEventListener('error',function(e){if(isChunkErr(e&&e.error)||isChunkErr(e&&e.message)){if(e&&e.preventDefault)e.preventDefault();recover();return;}var el=e&&e.target;if(el&&el.tagName==='SCRIPT'&&el.src&&el.src.indexOf('/_next/static/chunks/')!==-1){recover();}},true);window.addEventListener('unhandledrejection',function(e){if(isChunkErr(e&&e.reason)){if(e&&e.preventDefault)e.preventDefault();recover();}});})();`,
          }}
        />
        {/* Structured data for search engines. Inline JSON-LD is the
            documented pattern for App Router (next/script also works but adds
            a deferred script tag; inline guarantees crawlers see it). Uses
            sensible English defaults; localized values are provided by the
            [locale] layout's metadata where relevant. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              landingJsonLd({
                name: SITE.name,
                description:
                  'OKN is a community token on BNB Smart Chain. Earn via tasks, claim on-chain with Merkle proofs, or buy directly with BNB at a fixed rate.',
              }),
            ),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              tokenJsonLd({
                description:
                  'OKN is a community token on BNB Smart Chain. Earn via tasks, claim on-chain with Merkle proofs, or buy directly with BNB at a fixed rate.',
              }),
            ),
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
