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

const POPUP_DISMISSED_KEY = 'okn-ambassador-login-popup-dismissed-v1';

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
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Pure Image Container — No coded card chrome or HTML text */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[330px] sm:max-w-[380px]"
          >
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close announcement"
              data-testid="ambassador-home-popup-close"
              className="absolute top-3 right-3 z-20 flex size-8 items-center justify-center rounded-full bg-black/60 text-white/95 ring-1 ring-white/30 backdrop-blur-md hover:bg-black/85 hover:text-white active:scale-95 transition-all cursor-pointer"
            >
              <X className="size-4" />
            </button>

            <button
              type="button"
              onClick={handlePosterClick}
              data-testid="ambassador-home-popup-image-cta"
              aria-label="Become an OKNexus Top Ambassador"
              className="group block w-full overflow-hidden rounded-[26px] shadow-[0_24px_64px_rgba(0,0,0,0.75)] ring-1 ring-white/25 transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer focus:outline-none"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/ambassador-kit/ambassador-login-popup.jpg"
                alt="OKNexus Top Ambassador — Earn up to 20% Cash + $OKN Allocations. Become an Ambassador."
                referrerPolicy="no-referrer"
                className="block w-full h-auto object-cover select-none"
              />
            </button>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
