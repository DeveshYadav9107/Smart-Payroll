import { useCallback, useEffect, useState } from 'react';
import { useSmoothScroll } from '../context/SmoothScrollContext.jsx';

const DESKTOP_QUERY = '(min-width: 1024px)';

function matchesDesktop() {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia(DESKTOP_QUERY).matches;
}

export function useSidebarToggle() {
  const { resizeScroll } = useSmoothScroll();
  const [isDesktop, setIsDesktop] = useState(matchesDesktop);
  const [isSidebarOpen, setIsSidebarOpen] = useState(matchesDesktop);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(DESKTOP_QUERY);

    const handleBreakpointChange = (e) => {
      setIsDesktop(e.matches);
      setIsSidebarOpen(e.matches);
      window.setTimeout(() => resizeScroll?.(), 320);
    };

    mq.addEventListener('change', handleBreakpointChange);
    return () => mq.removeEventListener('change', handleBreakpointChange);
  }, [resizeScroll]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      resizeScroll?.();
    }, 320);
    return () => window.clearTimeout(timer);
  }, [isSidebarOpen, resizeScroll]);

  useEffect(() => {
    if (isDesktop || !isSidebarOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isDesktop, isSidebarOpen]);

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => !prev);
  }, []);

  const closeSidebarOnMobile = useCallback(() => {
    if (!isDesktop) {
      setIsSidebarOpen(false);
    }
  }, [isDesktop]);

  return {
    isDesktop,
    isSidebarOpen,
    setIsSidebarOpen,
    toggleSidebar,
    closeSidebarOnMobile,
    resizeScroll,
  };
}
