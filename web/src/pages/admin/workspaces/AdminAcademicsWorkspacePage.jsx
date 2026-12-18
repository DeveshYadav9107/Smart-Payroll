import { useSearchParams } from 'react-router-dom';
import { Calendar, Exam } from '@phosphor-icons/react';
import { AdminWorkspaceTabs } from '../../../components/AdminWorkspaceTabs.jsx';
import { TimetableTab } from '../students/TimetableTab.jsx';
import { ExamsResultsTab } from '../students/ExamsResultsTab.jsx';

const TABS = [
  { key: 'timetable', label: 'Class Timetable', icon: Calendar },
  { key: 'exams', label: 'Exams & Datesheet', icon: Exam },
];

export function AdminAcademicsWorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.key === requestedTab) ? requestedTab : 'timetable';

  const handleTabChange = (nextTab) => {
    setSearchParams({ tab: nextTab });
  };

  return (
    <section className="space-y-5">
      <AdminWorkspaceTabs
        title="Academics & Timetable"
        subtitle="Configure Mon–Sat class timetables linked to teachers, examination datesheets, and marks"
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      {activeTab === 'timetable' && <TimetableTab />}
      {activeTab === 'exams' && <ExamsResultsTab />}
    </section>
  );
}
