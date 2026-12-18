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
import { ClassRosterTeachersPanel } from './students/ClassRosterTeachersPanel.jsx';

const TABS = [
  { key: 'directory', label: 'Students Directory' },
  { key: 'classRoster', label: 'Class Roster & Teachers' },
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
        <h1 className="text-xl font-bold tracking-tight text-[#0A2240]">
          Students &amp; Academics Hub
        </h1>
        <p className="text-xs text-slate-500">
          Manage admissions, daily class attendance, timetables, examinations, fee verification, leaves, and notices
        </p>
      </div>

      <div className="prestige-card flex flex-wrap gap-1 p-1.5">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === tab.key
                ? 'bg-[#0A2240] text-[#DFB963]'
                : 'text-slate-600 hover:bg-[#FBF6EA] hover:text-[#0A2240]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'directory' && <StudentsDirectoryTab />}
      {activeTab === 'classRoster' && <ClassRosterTeachersPanel />}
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
