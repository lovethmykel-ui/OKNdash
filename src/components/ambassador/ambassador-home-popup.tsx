'use client';

/**
 * src/components/ambassador/ambassador-home-popup.tsx
 *
 * Image-only login announcement popup on the Home page (/app/portfolio).
 * Renders purely the graphic-designed Ambassador Program announcement poster image
 * (with its baked-in CTA button). Clicking the poster opens the Ambassador Program
 * onboarding modal; clicking the corner close button or backdrop dismisses it.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { openAmbassadorModal } from '@/lib/ambassador-store';
import { useHydrated } from '@/lib/hooks/use-hydrated';

const POPUP_DISMISSED_KEY = 'okn-ambassador-login-popup-dismissed-v3';

export function AmbassadorHomePopup() {
  const hydrated = useHydrated();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const alreadyDismissed = window.sessionStorage.getItem(POPUP_DISMISSED_KEY);
    if (!alreadyDismissed) {
      setVisible(true);
    }
  }, [hydrated]);

  const handleDismiss = () => {
    setVisible(false);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(POPUP_DISMISSED_KEY, '1');
      } catch {
        // ignore storage errors
      }
    }
  };

  const handlePosterClick = () => {
    handleDismiss();
    openAmbassadorModal('apply');
  };

  if (!hydrated || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {visible ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-5 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="OKNexus Top Ambassador Program Announcement"
          data-testid="ambassador-home-image-popup"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
          />

          {/* Pure Image Container + Bottom Close Button — Matches visual reference */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex w-full max-w-[336px] sm:max-w-[376px] flex-col items-center gap-4"
          >
            <button
              type="button"
              onClick={handlePosterClick}
              data-testid="ambassador-home-popup-image-cta"
              aria-label="Become an OKNexus Top Ambassador"
              className="group block w-fit max-w-full overflow-hidden rounded-[26px] shadow-[0_28px_72px_rgba(11,8,26,0.88),0_0_40px_rgba(122,18,245,0.22)] ring-1 ring-violet-300/25 transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/ambassador-kit/ambassador-login-popup-v3.jpg"
                alt="Become a Top Ambassador! 20% Cash + $OKN Allocations — Join & earn weekly allocations. Get started now!"
                referrerPolicy="no-referrer"
                className="block max-h-[calc(100dvh-124px)] w-auto max-w-full h-auto object-contain select-none"
              />
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close announcement"
              data-testid="ambassador-home-popup-close"
              className="flex size-10 items-center justify-center rounded-full bg-black/55 text-white/90 ring-1 ring-white/35 backdrop-blur-md hover:bg-black/80 hover:text-white active:scale-95 transition-all cursor-pointer"
            >
              <X className="size-4.5" />
            </button>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
