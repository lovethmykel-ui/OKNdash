import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import {
  OKNEXUS_WHITE_LOGO_PATH,
  parseShareCardQueryParams,
} from '@/lib/share-card';

export const dynamic = 'force-dynamic';

type RawSearchParams = Record<string, string | string[] | undefined>;

async function resolveRequestOrigin(): Promise<string> {
  const h = await headers();
  const host =
    h.get('x-forwarded-host') ||
    h.get('host') ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    'okn.network';
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

function toQueryString(raw: RawSearchParams): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) {
    const val = Array.isArray(v) ? v[0] : v;
    if (typeof val === 'string' && val.length > 0) {
      sp.set(k, val);
    }
  }
  return sp.toString();
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const snap = parseShareCardQueryParams(resolvedParams);
  const origin = await resolveRequestOrigin();
  const qs = toQueryString(resolvedParams);
  const ogImageUrl = `${origin}/api/share-card/image${qs ? `?${qs}` : ''}`;
  const pageUrl = `${origin}/share${qs ? `?${qs}` : ''}`;
  const title = `OKNexus · ${snap.badgeLabel} (${snap.headlineValue})`;
  const description = snap.shareSummary;
  const imageAlt = `${snap.handle} OKNexus ${snap.badgeLabel} Share Card`;

  return {
    title,
    description,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title,
      description,
      url: pageUrl,
      siteName: 'OKNexus',
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          secureUrl: ogImageUrl.startsWith('https://') ? ogImageUrl : undefined,
          type: 'image/png',
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [
        {
          url: ogImageUrl,
          alt: imageAlt,
        },
      ],
    },
  };
}

export default async function PublicShareCardPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const resolvedParams = await searchParams;
  const snap = parseShareCardQueryParams(resolvedParams);
  const qs = toQueryString(resolvedParams);
  const imageSrc = `/api/share-card/image${qs ? `?${qs}` : ''}`;
  const telegramBotUrl = `https://t.me/okntest001_bot?start=${encodeURIComponent(snap.referralCode)}`;

  return (
    <main className="min-h-dvh bg-[#F4F2FA] dark:bg-[#05060D] text-[#15121F] dark:text-white flex flex-col items-center justify-center px-4 py-10 transition-colors">
      <div className="w-full max-w-[680px] space-y-6">
        {/* Top Brand Lockup */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-[#090B12] ring-1 ring-[#7A12F5]/30 dark:bg-transparent dark:ring-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={OKNEXUS_WHITE_LOGO_PATH}
                alt="OKNexus"
                className="size-5 dark:size-7 object-contain"
                referrerPolicy="no-referrer"
              />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-[#15121F] dark:text-white">
              OKNexus
            </span>
          </div>
          <span className="rounded-lg border border-[#E2DCF0] bg-white px-2.5 py-1 text-xs font-semibold text-[#5E5775] shadow-2xs dark:border-white/10 dark:bg-white/[0.05] dark:text-white/70">
            Verified Snapshot
          </span>
        </div>

        {/* Rendered Social Share Card Image — Always Dark Obsidian */}
        <div className="overflow-hidden rounded-[26px] border border-[#7A12F5]/20 dark:border-white/10 bg-[#090B12] shadow-[0_24px_56px_rgba(32,16,74,0.22)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={`${snap.handle} OKNexus ${snap.badgeLabel} card`}
            className="w-full h-auto block"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Caption & Call-To-Action */}
        <div className="rounded-2xl border border-[#E2DCF0] bg-white p-5 shadow-[0_12px_32px_rgba(21,18,31,0.06)] dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold text-[#15121F] dark:text-white/90 leading-relaxed">
              {snap.shareSummary}
            </p>
            {snap.showRefCode ? (
              <p className="text-xs font-medium text-[#6B6482] dark:text-white/55">
                Referral code:{' '}
                <span className="font-mono font-bold text-[#7A12F5] dark:text-[#C4A6FF]">
                  {snap.referralCode}
                </span>
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#7A12F5] px-5 text-xs font-extrabold text-white shadow-[0_8px_20px_rgba(122,18,245,0.28)] hover:bg-[#8C38F7] transition-all active:scale-[0.98] whitespace-nowrap"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="size-4" />
            </Link>
            <a
              href={telegramBotUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#26A5E4] to-[#1A8CD8] px-4 text-xs font-extrabold text-white shadow-[0_8px_20px_rgba(34,158,217,0.28)] hover:brightness-110 transition-all active:scale-[0.98] whitespace-nowrap"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="size-4 shrink-0"
              >
                <path d="M21.426 3.553a1.25 1.25 0 0 0-1.335-.18L2.697 10.67c-.953.4-.907 1.766.071 2.1l4.385 1.503 1.685 5.293c.262.823 1.326 1.045 1.894.396l2.49-2.847 4.442 3.25c.723.529 1.75.144 1.944-.73l2.927-13.21a1.25 1.25 0 0 0-.109-2.872Zm-4.088 4.478-7.292 6.578a.6.6 0 0 0-.185.324l-.357 2.52-.978-3.073a.6.6 0 0 1 .26-.692l8.215-5.158c.32-.2.652.177.337.501Z" />
              </svg>
              <span>Join via Telegram</span>
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
