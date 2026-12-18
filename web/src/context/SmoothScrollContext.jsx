import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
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
      duration: 1.15,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5,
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

    return () => {
      window.removeEventListener('resize', scheduleResize);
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

  const scrollToSection = useCallback((sectionId, customOffset = -88) => {
    if (!sectionId) return;
    const selector = sectionId.startsWith('#') ? sectionId : `#${sectionId}`;
    const target = document.querySelector(selector);
    if (!target) return;

    if (lenisRef.current) {
      lenisRef.current.resize();
      lenisRef.current.scrollTo(target, {
        offset: customOffset,
        duration: 1.15,
        easing: EXPO_OUT_EASING,
      });
      return;
    }

    const top = target.getBoundingClientRect().top + window.scrollY + customOffset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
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

  return (
    <SmoothScrollContext.Provider
      value={{
        lenis: lenisRef.current,
        scrollToSection,
        scrollToTop,
        resizeScroll,
      }}
    >
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}
