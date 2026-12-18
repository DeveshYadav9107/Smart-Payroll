import { useSearchParams } from 'react-router-dom';
import { Megaphone, Newspaper, Umbrella } from '@phosphor-icons/react';
import { AdminWorkspaceTabs } from '../../../components/AdminWorkspaceTabs.jsx';
import { AdminHappeningsPage } from '../AdminHappeningsPage.jsx';
import { NotificationsTab } from '../students/NotificationsTab.jsx';
import { HolidaysPage } from '../HolidaysPage.jsx';

const TABS = [
  { key: 'happenings', label: 'Campus Happenings', icon: Newspaper },
  { key: 'announcements', label: 'Announcements & Notices', icon: Megaphone },
  { key: 'holidays', label: 'School Holidays', icon: Umbrella },
];

export function AdminFeedWorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.key === requestedTab) ? requestedTab : 'happenings';

  const handleTabChange = (nextTab) => {
    setSearchParams({ tab: nextTab });
  };

  return (
    <section className="space-y-5">
      <AdminWorkspaceTabs
        title="Campus Feed & Holidays"
        subtitle="Moderate Admin and faculty happenings, broadcast school notices, and maintain the academic holiday calendar"
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      {activeTab === 'happenings' && <AdminHappeningsPage embedded />}
      {activeTab === 'announcements' && <NotificationsTab />}
      {activeTab === 'holidays' && <HolidaysPage embedded />}
    </section>
  );
}
