import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import {
  buildChartSvgPaths,
  getShareCardCurveShape,
  parseShareCardQueryParams,
} from '@/lib/share-card';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function WhiteOknMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" fill="none">
      <path
        d="M 41 251 C 32 251 33 240 36 227 C 56 135 129 63 221 43 C 239 39 258 39 266 42 C 272 45 270 53 263 60 L 207 109 C 202 114 196 116 189 118 C 134 134 94 176 79 224 C 76 232 71 239 63 244 L 49 250 C 46 251 43 251 41 251 Z"
        fill="#FFFFFF"
      />
      <path
        d="M 339 42 L 434 42 C 442 42 446 50 440 57 L 176 318 C 171 323 171 329 176 334 L 302 458 C 308 464 304 472 296 472 L 198 472 C 191 472 185 469 180 464 L 58 342 C 49 333 49 318 58 309 L 325 48 C 329 44 334 42 339 42 Z"
        fill="#FFFFFF"
      />
      <path
        d="M 251 292 C 257 286 266 286 273 292 L 457 458 C 464 464 460 472 451 472 L 357 472 C 350 472 344 469 339 464 L 224 349 C 216 341 216 328 224 319 L 251 292 Z"
        fill="#FFFFFF"
      />
      <path
        d="M 412 124 C 417 120 424 121 429 127 C 464 176 479 241 470 306 C 466 338 455 369 439 396 C 434 404 426 405 419 399 L 389 370 C 383 364 381 356 385 347 C 406 299 406 242 384 193 C 381 186 381 178 386 171 L 407 132 C 409 128 410 126 412 124 Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export async function GET(req: NextRequest) {
  const rawParams: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((value, key) => {
    rawParams[key] = value;
  });

  const snap = parseShareCardQueryParams(rawParams);
  const curve = getShareCardCurveShape(snap.variant, snap.timeframe);
  const accentColor = snap.isPositive ? '#18E074' : '#FF5A5F';
  const chart = buildChartSvgPaths(curve, 440, 210, 18, 22);

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '16px',
          background: 'linear-gradient(135deg, #7A12F5 0%, #5B3DF5 55%, #2563EB 100%)',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        }}
      >
        {/* Main Dark Obsidian Surface */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            backgroundColor: '#090B12',
            borderRadius: '28px',
            border: '1.5px solid rgba(255,255,255,0.08)',
            padding: '38px 44px',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Left Column: User + Headline + Submetrics */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              width: '610px',
            }}
          >
            {/* User Identity Row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '9999px',
                  background: 'linear-gradient(135deg, #7A12F5 0%, #09B4FF 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  fontSize: '24px',
                  fontWeight: 800,
                }}
              >
                {snap.initials}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ fontSize: '28px', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.1 }}>
                  {snap.handle}
                </div>
                <div style={{ display: 'flex' }}>
                  <div
                    style={{
                      backgroundColor: 'rgba(122, 18, 245, 0.28)',
                      color: '#C4A6FF',
                      fontSize: '16px',
                      fontWeight: 700,
                      padding: '4px 12px',
                      borderRadius: '8px',
                    }}
                  >
                    {snap.badgeLabel}
                  </div>
                </div>
              </div>
            </div>

            {/* Primary Figure + Delta */}
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: '18px' }}>
              <div
                style={{
                  fontSize: '68px',
                  fontWeight: 900,
                  color: '#FFFFFF',
                  letterSpacing: '-0.03em',
                  lineHeight: 1,
                }}
              >
                {snap.headlineValue}
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '14px',
                  marginTop: '14px',
                }}
              >
                <span style={{ fontSize: '28px', fontWeight: 800, color: accentColor }}>
                  {snap.deltaLabel}
                </span>
                <span style={{ fontSize: '24px', fontWeight: 600, color: 'rgba(255,255,255,0.45)' }}>
                  {snap.timeframe}
                </span>
              </div>
            </div>

            {/* 3-Metric Telemetry Strip */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                gap: '34px',
                borderTop: '1px solid rgba(255,255,255,0.08)',
                paddingTop: '20px',
                marginTop: '20px',
              }}
            >
              {snap.subMetrics.slice(0, 3).map((m) => (
                <div key={m.label} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span
                    style={{
                      fontSize: '14px',
                      fontWeight: 700,
                      color: 'rgba(255,255,255,0.45)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                    }}
                  >
                    {m.label}
                  </span>
                  <span style={{ fontSize: '22px', fontWeight: 800, color: 'rgba(255,255,255,0.94)' }}>
                    {m.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Top-Right White OKNexus Mark + Sparkline Chart */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              width: '460px',
            }}
          >
            {/* Top-Right OKNexus White Logo Badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '8px 16px',
                borderRadius: '14px',
                backgroundColor: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <WhiteOknMark size={26} />
              <span style={{ color: '#FFFFFF', fontSize: '18px', fontWeight: 800, letterSpacing: '-0.02em' }}>
                OKNexus
              </span>
            </div>

            {/* Clean Trend Chart Box */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                width: '440px',
                height: '240px',
                justifyContent: 'flex-end',
                borderRadius: '18px',
                backgroundColor: 'rgba(255,255,255,0.025)',
                border: '1px solid rgba(255,255,255,0.06)',
                padding: '12px',
              }}
            >
              <svg width="416" height="210" viewBox="0 0 440 210">
                <line x1="0" y1="22" x2="440" y2="22" stroke="rgba(255,255,255,0.07)" strokeWidth="1.5" />
                <line x1="0" y1="188" x2="440" y2="188" stroke="rgba(255,255,255,0.07)" strokeWidth="1.5" />
                <path d={chart.areaPath} fill={snap.isPositive ? 'rgba(24,224,116,0.18)' : 'rgba(255,90,95,0.18)'} />
                <path
                  d={chart.linePath}
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Integrated Brand Footer Bar with OKNexus White Logo Lockup */}
        <div
          style={{
            height: '92px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 26px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <WhiteOknMark size={42} />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ color: '#FFFFFF', fontSize: '30px', fontWeight: 900, lineHeight: 1.05 }}>
                OKNexus
              </span>
              <span
                style={{
                  color: 'rgba(255,255,255,0.8)',
                  fontSize: '13px',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                }}
              >
                $OKN ECOSYSTEM
              </span>
            </div>
          </div>

          {snap.showRefCode ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ color: 'rgba(255,255,255,0.82)', fontSize: '16px', fontWeight: 600 }}>
                Earn bonus with code
              </span>
              <span style={{ color: '#FFFFFF', fontSize: '26px', fontWeight: 900, letterSpacing: '0.02em' }}>
                {snap.referralCode}
              </span>
            </div>
          ) : (
            <span style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: 800 }}>okn.network</span>
          )}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
      },
    },
  );
}
