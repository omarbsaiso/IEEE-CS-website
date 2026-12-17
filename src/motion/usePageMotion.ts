import {useEffect, useState, type RefObject} from 'react';
import {prefersReducedMotion} from './tokens';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => prefersReducedMotion());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    setReduced(mq.matches);

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return reduced;
}

export interface PageMotionLifecycle {
  stageReady: boolean;
  cycleKey: number;
  reducedMotion: boolean;
}

/**
 * Coordinates in-page entrance timing with page visibility (`isOpen`) and the
 * Particle Dive transition overlay (`isTransitioning`), ensuring entrances start
 * right as the page becomes visible and replay cleanly on revisit.
 */
export function usePageLifecycle(
  isOpen: boolean,
  isTransitioning: boolean,
): PageMotionLifecycle {
  const reducedMotion = useReducedMotion();
  const [stageReady, setStageReady] = useState<boolean>(() => isOpen && !isTransitioning);
  const [cycleKey, setCycleKey] = useState<number>(0);

  useEffect(() => {
    if (!isOpen) {
      setStageReady(false);
      return;
    }

    if (isTransitioning) {
      setStageReady(false);
      return;
    }

    const raf = requestAnimationFrame(() => {
      setCycleKey((prev) => prev + 1);
      setStageReady(true);
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen, isTransitioning]);

  return {stageReady, cycleKey, reducedMotion};
}

/**
 * Observes `[data-reveal]` descendants inside a fixed page scroll container.
 * - Reveals above-the-fold elements immediately when `stageReady` turns true.
 * - Reveals lower elements progressively as the user scrolls down.
 * - Preserves revealed state when scrolling back up (no disappearing elements).
 * - Cleans up observer, scroll listeners, and timers on close/unmount.
 */
export function useScrollReveal(
  containerRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
  stageReady: boolean,
  reducedMotion: boolean,
  watchKey: string | number = 0,
): void {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const nodes = Array.from(container.querySelectorAll<HTMLElement>('[data-reveal]'));

    if (!isOpen) {
      nodes.forEach((node) => {
        node.removeAttribute('data-revealed');
      });
      return;
    }

    if (reducedMotion) {
      nodes.forEach((node) => {
        node.setAttribute('data-revealed', 'true');
      });
      return;
    }

    if (!stageReady) {
      return;
    }

    let disposed = false;
    let rafId = 0;

    const revealIntersectingFallback = () => {
      if (disposed) return;
      const rootRect = container.getBoundingClientRect();
      const viewportBottom = rootRect.height > 0 ? rootRect.bottom : window.innerHeight;
      const viewportTop = rootRect.height > 0 ? rootRect.top : 0;

      nodes.forEach((node) => {
        if (node.getAttribute('data-revealed') === 'true') return;
        const rect = node.getBoundingClientRect();
        // Reveal if within viewport or already scrolled past above it
        if (rect.top <= viewportBottom - 24 && rect.bottom >= viewportTop - 40) {
          node.setAttribute('data-revealed', 'true');
        } else if (rect.bottom < viewportTop) {
          node.setAttribute('data-revealed', 'true');
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (disposed) return;
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top < container.getBoundingClientRect().top) {
            (entry.target as HTMLElement).setAttribute('data-revealed', 'true');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        root: container,
        threshold: 0.05,
        rootMargin: '0px 0px -3% 0px',
      },
    );

    nodes.forEach((node) => {
      if (node.getAttribute('data-revealed') !== 'true') {
        observer.observe(node);
      }
    });

    // Immediate sweep for above-the-fold items in case IO fires a frame late
    rafId = requestAnimationFrame(() => {
      revealIntersectingFallback();
    });

    const onScrollOrResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(revealIntersectingFallback);
    };

    container.addEventListener('scroll', onScrollOrResize, {passive: true});
    window.addEventListener('resize', onScrollOrResize, {passive: true});

    // Safety guarantee: ensure no visible content remains stuck unrevealed after transition
    const safetyTimer = window.setTimeout(revealIntersectingFallback, 260);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
      observer.disconnect();
      container.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [containerRef, isOpen, stageReady, reducedMotion, watchKey]);
}

/**
 * Drives smooth bidirectional `--page-scroll-y` CSS custom property on the
 * page scroll container using passive scroll listeners + requestAnimationFrame.
 */
export function useContainerParallax(
  containerRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
  reducedMotion: boolean,
): void {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!isOpen || reducedMotion) {
      container.style.setProperty('--page-scroll-y', '0px');
      container.style.setProperty('--page-scroll-progress', '0');
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const scrollTop = container.scrollTop;
      const maxScroll = Math.max(1, container.scrollHeight - container.clientHeight);
      const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));
      container.style.setProperty('--page-scroll-y', `${scrollTop.toFixed(1)}px`);
      container.style.setProperty('--page-scroll-progress', progress.toFixed(4));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(update);
      }
    };

    update();
    container.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', onScroll, {passive: true});

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      container.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [containerRef, isOpen, reducedMotion]);
}
