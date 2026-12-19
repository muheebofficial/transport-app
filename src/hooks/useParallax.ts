import { useEffect, type RefObject } from 'react';

/**
 * Scroll-linked parallax for one element.
 *
 * The element drifts vertically against its parent as the parent crosses the
 * viewport (centre of screen = no offset). The element must be sized taller
 * than its parent by `strength` on each side so no edge is ever exposed.
 * Only transforms are written (no layout work), and only while on screen.
 */
export function useParallax(
  ref: RefObject<HTMLElement | null>,
  strength = 0.08
): void {
  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let visible = false;
    let raf = 0;

    const update = () => {
      raf = 0;
      const r = host.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const raw = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      const p = Math.max(-1, Math.min(1, raw));
      el.style.transform = `translate3d(0, ${(-p * strength * r.height).toFixed(1)}px, 0)`;
    };
    const schedule = () => {
      if (visible && !raf) raf = requestAnimationFrame(update);
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible) schedule();
      },
      { rootMargin: '80px 0px' }
    );
    io.observe(host);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      io.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, strength]);
}
