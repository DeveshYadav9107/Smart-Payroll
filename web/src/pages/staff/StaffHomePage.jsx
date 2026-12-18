import { useEffect, useState } from 'react';
import { StaffDashboard } from './StaffDashboard.jsx';
import { StaffSinglePagePortal } from './StaffSinglePagePortal.jsx';

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  return isDesktop;
}

export function StaffHomePage() {
  const isDesktop = useIsDesktop();
  return isDesktop ? <StaffSinglePagePortal /> : <StaffDashboard />;
}
