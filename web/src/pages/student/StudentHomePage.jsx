import { useEffect, useState } from 'react';
import { StudentDashboard } from './StudentDashboard.jsx';
import { StudentSinglePagePortal } from './StudentSinglePagePortal.jsx';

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

export function StudentHomePage() {
  const isDesktop = useIsDesktop();
  return isDesktop ? <StudentSinglePagePortal /> : <StudentDashboard />;
}
