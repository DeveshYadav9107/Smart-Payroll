import { useSearchParams } from 'react-router-dom';
import { BookOpen, Calendar, Key, Users } from '@phosphor-icons/react';
import { AdminWorkspaceTabs } from '../../../components/AdminWorkspaceTabs.jsx';
import { CsvExportButton } from '../../../components/CsvExportButton.jsx';
import { EmployeesPage } from '../EmployeesPage.jsx';
import { TeacherSubjectsPage } from '../TeacherSubjectsPage.jsx';
import { StaffCredentialsPage } from '../StaffCredentialsPage.jsx';
import { StaffLeavesTab } from '../StaffLeavesTab.jsx';

const TABS = [
  { key: 'directory', label: 'Teachers & Staff', icon: Users },
  { key: 'subjects', label: 'Subject Assignments', icon: BookOpen },
  { key: 'credentials', label: 'Credentials & Reset', icon: Key },
  { key: 'leaves', label: 'Staff Leaves', icon: Calendar },
];

export function AdminTeachersWorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.key === requestedTab) ? requestedTab : 'directory';

  const handleTabChange = (nextTab) => {
    setSearchParams({ tab: nextTab });
  };

  return (
    <section className="space-y-5">
      <AdminWorkspaceTabs
        title="Teachers & Subject Allocations"
        subtitle="Manage faculty profiles, subject-teacher access controls, credentials, and leave approvals"
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        rightAction={
          <CsvExportButton
            endpoint="employees.csv"
            filename="employees.csv"
            label="Export Staff CSV"
          />
        }
      />

      {activeTab === 'directory' && <EmployeesPage embedded />}
      {activeTab === 'subjects' && <TeacherSubjectsPage embedded />}
      {activeTab === 'credentials' && <StaffCredentialsPage embedded />}
      {activeTab === 'leaves' && <StaffLeavesTab />}
    </section>
  );
}
