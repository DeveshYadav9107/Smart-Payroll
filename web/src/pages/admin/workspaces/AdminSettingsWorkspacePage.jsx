import { useSearchParams } from 'react-router-dom';
import { Buildings, FolderOpen, Hash } from '@phosphor-icons/react';
import { AdminWorkspaceTabs } from '../../../components/AdminWorkspaceTabs.jsx';
import { SchoolProfilePage } from '../SchoolProfilePage.jsx';
import { DepartmentsPage } from '../DepartmentsPage.jsx';
import { NumberSeriesPage } from '../NumberSeriesPage.jsx';

const TABS = [
  { key: 'school', label: 'School Profile & Logo', icon: Buildings },
  { key: 'departments', label: 'Departments', icon: FolderOpen },
  { key: 'numberSeries', label: 'Number Series', icon: Hash },
];

export function AdminSettingsWorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.key === requestedTab) ? requestedTab : 'school';

  const handleTabChange = (nextTab) => {
    setSearchParams({ tab: nextTab });
  };

  return (
    <section className="space-y-5">
      <AdminWorkspaceTabs
        title="School Settings & Master Config"
        subtitle="Update official institution profile, logo crest, staff departments, and auto-numbering series"
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      {activeTab === 'school' && <SchoolProfilePage embedded />}
      {activeTab === 'departments' && <DepartmentsPage embedded />}
      {activeTab === 'numberSeries' && <NumberSeriesPage embedded />}
    </section>
  );
}
