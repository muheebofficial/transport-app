import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useParallax } from '../hooks/useParallax';

// Image drifts by up to 7% of the frame height; the layer is oversized by the
// same amount so the frame edges never show.
const MEDIA_PARALLAX = 0.07;

interface RevealBlockProps {
  children: React.ReactNode;
  direction?: 'up' | 'left' | 'right' | 'scale';
  delayMs?: number;
  className?: string;
}

export const RevealBlock: React.FC<RevealBlockProps> = ({
  children,
  direction = 'up',
  delayMs = 0,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const baseClass =
    direction === 'left'
      ? 'story-reveal-left'
      : direction === 'right'
        ? 'story-reveal-right'
        : direction === 'scale'
          ? 'story-reveal-scale'
          : 'story-reveal';

  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`${baseClass} ${visible ? 'story-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

interface StoryMediaFrameProps {
  src: string;
  alt: string;
  captionKicker?: string;
  captionTitle?: string;
  aspectClass?: string;
  kenBurns?: boolean;
}

export const StoryMediaFrame: React.FC<StoryMediaFrameProps> = ({
  src,
  alt,
  captionKicker,
  captionTitle,
  aspectClass = 'aspect-[16/10]',
  kenBurns = true,
}) => {
  const [imgError, setImgError] = useState(false);
  const layerRef = useRef<HTMLDivElement | null>(null);
  useParallax(layerRef, MEDIA_PARALLAX);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 ${aspectClass}`}
    >
      {!imgError ? (
        <div
          ref={layerRef}
          className="absolute inset-x-0 will-change-transform"
          style={{
            top: `-${MEDIA_PARALLAX * 100}%`,
            bottom: `-${MEDIA_PARALLAX * 100}%`,
          }}
        >
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            className={`h-full w-full object-cover ${kenBurns ? 'animate-ken-burns' : ''}`}
          />
        </div>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-emerald-950 p-6 text-center text-white">
          <ShieldCheck className="h-8 w-8 text-emerald-400" />
          <p className="mt-2 text-sm font-medium">{alt}</p>
        </div>
      )}

      {(captionKicker || captionTitle) && (
        <>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5 md:p-6 text-white">
            {captionKicker && (
              <p className="text-xs font-medium text-emerald-300">
                {captionKicker}
              </p>
            )}
            {captionTitle && (
              <p className="mt-1 text-base md:text-lg font-semibold text-white">
                {captionTitle}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};

interface MotionMetricProps {
  target: number;
  prefix?: string;
  suffix?: string;
  label: string;
  sublabel: string;
}

export const MotionMetricCard: React.FC<MotionMetricProps> = ({
  target,
  prefix = '',
  suffix = '',
  label,
  sublabel,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [displayVal, setDisplayVal] = useState(target);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setDisplayVal(target);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const start = performance.now();
          const duration = 900;
          const step = (now: number) => {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            setDisplayVal(Math.round(target * eased));
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target]);

  return (
    <div
      ref={ref}
      className="rounded-xl border border-slate-200 bg-white p-5 transition-transform duration-300 hover:-translate-y-0.5"
    >
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
        {prefix}
        {displayVal.toLocaleString('en-NG')}
        {suffix}
      </p>
      <p className="mt-1 text-xs text-slate-600">{sublabel}</p>
    </div>
  );
};
