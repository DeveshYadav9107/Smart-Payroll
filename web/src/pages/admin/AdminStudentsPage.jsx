import { useState } from 'react';
import { StudentsDirectoryTab } from './students/StudentsDirectoryTab.jsx';
import { StudentAttendanceTab } from './students/StudentAttendanceTab.jsx';
import { TimetableTab } from './students/TimetableTab.jsx';
import { ExamsResultsTab } from './students/ExamsResultsTab.jsx';
import { FeesVerificationTab } from './students/FeesVerificationTab.jsx';
import { FeeStatementsTab } from './students/FeeStatementsTab.jsx';
import { StudentLeavesTab } from './students/StudentLeavesTab.jsx';
import { YearlyResultsTab } from './students/YearlyResultsTab.jsx';
import { NotificationsTab } from './students/NotificationsTab.jsx';

const TABS = [
  { key: 'directory', label: 'Students Directory' },
  { key: 'attendance', label: 'Student Attendance' },
  { key: 'timetable', label: 'Time Table' },
  { key: 'exams', label: 'Exams & Results' },
  { key: 'yearlyResults', label: 'Yearly Results' },
  { key: 'fees', label: 'Fee Records & Verification' },
  { key: 'feeStatements', label: 'Fee Statements' },
  { key: 'leaves', label: 'Student Leaves' },
  { key: 'notifications', label: 'Notifications' },
];

export function AdminStudentsPage() {
  const [activeTab, setActiveTab] = useState('directory');

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-[#0B2545]">Students &amp; Academics Hub</h1>
        <p className="text-xs text-slate-500">
          Manage admissions, daily class attendance, timetables, examinations, fee verification, leaves, and notices
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-xl border border-[#E5E9F2] bg-white p-1.5 shadow-xs">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === tab.key
                ? 'bg-[#0B2545] text-[#E3C68A]'
                : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'directory' && <StudentsDirectoryTab />}
      {activeTab === 'attendance' && <StudentAttendanceTab />}
      {activeTab === 'timetable' && <TimetableTab />}
      {activeTab === 'exams' && <ExamsResultsTab />}
      {activeTab === 'yearlyResults' && <YearlyResultsTab />}
      {activeTab === 'fees' && <FeesVerificationTab />}
      {activeTab === 'feeStatements' && <FeeStatementsTab />}
      {activeTab === 'leaves' && <StudentLeavesTab />}
      {activeTab === 'notifications' && <NotificationsTab />}
    </section>
  );
}
