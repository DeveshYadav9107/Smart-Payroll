import { useCallback, useEffect, useRef, useState } from 'react';
import { useSmoothScroll } from '../context/SmoothScrollContext.jsx';

export function useActiveSectionSpy({
  sectionIds = [],
  isActiveRoute = true,
  headerOffset = 140,
} = {}) {
  const { scrollToSection } = useSmoothScroll();
  const [activeSectionId, setActiveSectionId] = useState(sectionIds[0] || '');

  const isClickScrollingRef = useRef(false);
  const clickTargetRef = useRef(null);
  const unlockTimerRef = useRef(null);
  const sectionIdsKey = sectionIds.join('|');

  const clearClickLock = useCallback(() => {
    if (unlockTimerRef.current) {
      clearTimeout(unlockTimerRef.current);
      unlockTimerRef.current = null;
    }
    isClickScrollingRef.current = false;
    clickTargetRef.current = null;
  }, []);

  const computeActiveSection = useCallback(() => {
    if (!isActiveRoute || isClickScrollingRef.current) return;
    const ids = sectionIdsKey ? sectionIdsKey.split('|') : [];
    const mounted = ids
      .map((id) => ({ id, el: document.getElementById(id) }))
      .filter((item) => Boolean(item.el));

    if (mounted.length === 0) return;

    const scrollTop = window.scrollY || window.pageYOffset || 0;
    const maxScrollBottom = document.documentElement.scrollHeight;

    // Bottom-of-Page Rule: reliably highlight the final section at page end
    if (window.innerHeight + scrollTop >= maxScrollBottom - 28) {
      setActiveSectionId(mounted[mounted.length - 1].id);
      return;
    }

    // Top-of-Page Rule
    if (scrollTop <= 40) {
      setActiveSectionId(mounted[0].id);
      return;
    }

    // Standard Mid-Page Rule: pick last mounted section whose top <= headerOffset
    let nextActive = mounted[0].id;
    for (const item of mounted) {
      const rectTop = item.el.getBoundingClientRect().top;
      if (rectTop <= headerOffset) {
        nextActive = item.id;
      }
    }

    setActiveSectionId(nextActive);
  }, [isActiveRoute, sectionIdsKey, headerOffset]);

  useEffect(() => {
    if (!isActiveRoute) {
      clearClickLock();
      return undefined;
    }

    let rafId = null;
    const onScroll = () => {
      if (isClickScrollingRef.current) return;
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        computeActiveSection();
      });
    };

    const onManualInput = () => {
      if (isClickScrollingRef.current) {
        clearClickLock();
      }
    };

    const initTimer = window.setTimeout(computeActiveSection, 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onManualInput, { passive: true });
    window.addEventListener('touchstart', onManualInput, { passive: true });

    return () => {
      window.clearTimeout(initTimer);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onManualInput);
      window.removeEventListener('touchstart', onManualInput);
      clearClickLock();
    };
  }, [isActiveRoute, computeActiveSection, clearClickLock]);

  const scrollToTrackedSection = useCallback(
    (sectionId, customOffset = -88) => {
      if (!sectionId) return;
      clearClickLock();

      setActiveSectionId(sectionId);
      isClickScrollingRef.current = true;
      clickTargetRef.current = sectionId;

      unlockTimerRef.current = window.setTimeout(() => {
        clearClickLock();
      }, 1050);

      scrollToSection(sectionId, customOffset, {
        duration: 0.9,
        onComplete: () => {
          if (clickTargetRef.current === sectionId) {
            setActiveSectionId(sectionId);
          }
          clearClickLock();
        },
      });
    },
    [clearClickLock, scrollToSection]
  );

  return {
    activeSectionId,
    setActiveSectionId,
    scrollToTrackedSection,
    refreshActiveSection: computeActiveSection,
  };
}
