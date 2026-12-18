import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';

const SmoothScrollContext = createContext({
  lenis: null,
  scrollToSection: () => {},
  scrollToTop: () => {},
  resizeScroll: () => {},
});

const EXPO_OUT_EASING = (t) => (t === 1 ? 1 : Math.min(1, 1.001 - Math.pow(2, -10 * t)));

export function SmoothScrollProvider({ children }) {
  const lenisRef = useRef(null);
  const rafRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      return undefined;
    }

    const lenis = new Lenis({
      lerp: 0.085,
      duration: 1.05,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.4,
      autoResize: true,
    });

    lenisRef.current = lenis;

    const raf = (time) => {
      lenis.raf(time);
      rafRef.current = window.requestAnimationFrame(raf);
    };
    rafRef.current = window.requestAnimationFrame(raf);

    // Sync Lenis scroll bounds dynamically whenever async sections expand or contract
    let resizeRaf = null;
    const scheduleResize = () => {
      if (resizeRaf !== null) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = null;
        lenisRef.current?.resize();
      });
    };

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      resizeObserver = new ResizeObserver(scheduleResize);
      resizeObserver.observe(document.body);
    }

    window.addEventListener('resize', scheduleResize, { passive: true });
    window.addEventListener('load', scheduleResize, { passive: true });

    return () => {
      window.removeEventListener('resize', scheduleResize);
      window.removeEventListener('load', scheduleResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (resizeRaf !== null) {
        window.cancelAnimationFrame(resizeRaf);
      }
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
      window.requestAnimationFrame(() => lenisRef.current?.resize());
    } else if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  const scrollToSection = useCallback((sectionId, customOffset = -88, options = {}) => {
    if (!sectionId) return;
    const selector = sectionId.startsWith('#') ? sectionId : `#${sectionId}`;
    const target = document.querySelector(selector);
    if (!target) {
      options.onComplete?.();
      return;
    }

    const duration = typeof options.duration === 'number' ? options.duration : 0.9;

    if (lenisRef.current) {
      lenisRef.current.resize();
      const targetRectTop = target.getBoundingClientRect().top;
      const desiredTop = Math.max(0, window.scrollY + targetRectTop + customOffset);
      if (Math.abs(desiredTop - window.scrollY) < 2) {
        options.onComplete?.();
        return;
      }

      lenisRef.current.scrollTo(target, {
        offset: customOffset,
        duration,
        easing: EXPO_OUT_EASING,
        onComplete: () => {
          options.onComplete?.();
        },
      });
      return;
    }

    const top = target.getBoundingClientRect().top + window.scrollY + customOffset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    window.setTimeout(() => options.onComplete?.(), 300);
  }, []);

  const scrollToTop = useCallback((immediate = false) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate, duration: 0.9, easing: EXPO_OUT_EASING });
      return;
    }
    window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
  }, []);

  const resizeScroll = useCallback(() => {
    lenisRef.current?.resize();
  }, []);

  const contextValue = useMemo(
    () => ({
      get lenis() {
        return lenisRef.current;
      },
      scrollToSection,
      scrollToTop,
      resizeScroll,
    }),
    [scrollToSection, scrollToTop, resizeScroll]
  );

  return (
    <SmoothScrollContext.Provider value={contextValue}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}
