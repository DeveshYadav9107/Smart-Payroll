import { useSearchParams } from 'react-router-dom';
import { Bus, Trophy } from '@phosphor-icons/react';
import { AdminWorkspaceTabs } from '../../../components/AdminWorkspaceTabs.jsx';
import { AdminTransportPage } from '../AdminTransportPage.jsx';
import { AdminScholarshipsPage } from '../AdminScholarshipsPage.jsx';

const TABS = [
  { key: 'transport', label: 'Transport Routes & Students', icon: Bus },
  { key: 'scholarships', label: 'Scholarships & Cancellations', icon: Trophy },
];

export function AdminFacilitiesWorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.key === requestedTab) ? requestedTab : 'transport';

  const handleTabChange = (nextTab) => {
    setSearchParams({ tab: nextTab });
  };

  return (
    <section className="space-y-5">
      <AdminWorkspaceTabs
        title="Transport & Scholarships"
        subtitle="Manage school bus routes, stop fee tiers, merit scholarships, form fee verification, and cancellation approvals"
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      {activeTab === 'transport' && <AdminTransportPage embedded />}
      {activeTab === 'scholarships' && <AdminScholarshipsPage embedded />}
    </section>
  );
}
