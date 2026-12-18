import { useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  ChalkboardTeacher,
  ChartBar,
  ClipboardText,
  GraduationCap,
} from '@phosphor-icons/react';
import { AdminWorkspaceTabs } from '../../../components/AdminWorkspaceTabs.jsx';
import { CsvExportButton } from '../../../components/CsvExportButton.jsx';
import { StudentsDirectoryTab } from '../students/StudentsDirectoryTab.jsx';
import { ClassRosterTeachersPanel } from '../students/ClassRosterTeachersPanel.jsx';
import { StudentAttendanceTab } from '../students/StudentAttendanceTab.jsx';
import { YearlyResultsTab } from '../students/YearlyResultsTab.jsx';
import { StudentLeavesTab } from '../students/StudentLeavesTab.jsx';

const TABS = [
  { key: 'directory', label: 'Students Directory', icon: GraduationCap },
  { key: 'roster', label: 'Class Roster & Teachers', icon: ChalkboardTeacher },
  { key: 'attendance', label: 'Student Attendance', icon: CalendarCheck },
  { key: 'yearlyResults', label: 'Yearly Results', icon: ChartBar },
  { key: 'leaves', label: 'Student Leaves', icon: ClipboardText },
];

export function AdminStudentsWorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.key === requestedTab) ? requestedTab : 'directory';

  const handleTabChange = (nextTab) => {
    setSearchParams({ tab: nextTab });
  };

  return (
    <section className="space-y-5">
      <AdminWorkspaceTabs
        title="Students & Roster Hub"
        subtitle="Manage admissions, class rosters, daily attendance, multi-year results, and leave approvals"
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        rightAction={
          <CsvExportButton
            endpoint="students.csv"
            filename="students.csv"
            label="Export Students CSV"
          />
        }
      />

      {activeTab === 'directory' && <StudentsDirectoryTab />}
      {activeTab === 'roster' && <ClassRosterTeachersPanel />}
      {activeTab === 'attendance' && <StudentAttendanceTab />}
      {activeTab === 'yearlyResults' && <YearlyResultsTab />}
      {activeTab === 'leaves' && <StudentLeavesTab />}
    </section>
  );
}
