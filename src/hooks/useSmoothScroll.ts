import { useEffect } from 'react';

/**
 * Inertia ("flowing") scrolling for the public website.
 *
 * - Lenis is loaded on demand so it never delays first paint.
 * - Skipped for visitors who prefer reduced motion and on touch screens, where
 *   the phone's own momentum scrolling is already smooth.
 * - Turned off inside the signed-in portal (maps, modals and dashboards have
 *   their own scroll areas).
 */
export function useSmoothScroll(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    let cancelled = false;
    let rafId = 0;
    let destroy: (() => void) | undefined;

    void import('lenis').then(({ default: Lenis }) => {
      if (cancelled) return;
      const lenis = new Lenis({
        lerp: 0.09,
        wheelMultiplier: 0.95,
        smoothWheel: true,
      });
      document.documentElement.classList.add('lenis', 'lenis-smooth');
      const loop = (time: number) => {
        lenis.raf(time);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
      destroy = () => {
        cancelAnimationFrame(rafId);
        lenis.destroy();
        document.documentElement.classList.remove('lenis', 'lenis-smooth');
      };
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      destroy?.();
    };
  }, [enabled]);
}
