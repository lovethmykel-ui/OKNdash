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
    <main className="min-h-dvh bg-[#05060D] text-white flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[680px] space-y-6">
        {/* Top Brand Lockup with OKNexus White Logo */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={OKNEXUS_WHITE_LOGO_PATH}
              alt="OKNexus"
              className="size-7 object-contain"
              referrerPolicy="no-referrer"
            />
            <span className="text-lg font-extrabold tracking-tight text-white">OKNexus</span>
          </div>
          <span className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs font-semibold text-white/70">
            Verified Snapshot
          </span>
        </div>

        {/* Rendered Social Share Card Image */}
        <div className="overflow-hidden rounded-[26px] border border-white/10 bg-[#090B12] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={`${snap.handle} OKNexus ${snap.badgeLabel} card`}
            className="w-full h-auto block"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Caption & Call-To-Action */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold text-white/90 leading-relaxed">
              {snap.shareSummary}
            </p>
            {snap.showRefCode ? (
              <p className="text-xs font-medium text-white/55">
                Referral code:{' '}
                <span className="font-mono font-bold text-[#C4A6FF]">{snap.referralCode}</span>
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#7A12F5] px-5 text-xs font-extrabold text-white hover:bg-[#8C38F7] transition-colors whitespace-nowrap"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="size-4" />
            </Link>
            <a
              href={telegramBotUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] px-4 text-xs font-bold text-white hover:bg-white/12 transition-colors whitespace-nowrap"
            >
              Join via Telegram
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
