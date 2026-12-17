import { useState } from 'react';
import { StudentsDirectoryTab } from './students/StudentsDirectoryTab.jsx';
import { StudentAttendanceTab } from './students/StudentAttendanceTab.jsx';
import { TimetableTab } from './students/TimetableTab.jsx';
import { ExamsResultsTab } from './students/ExamsResultsTab.jsx';
import { FeesVerificationTab } from './students/FeesVerificationTab.jsx';
import { StudentLeavesTab } from './students/StudentLeavesTab.jsx';
import { NotificationsTab } from './students/NotificationsTab.jsx';

const TABS = [
  { key: 'directory', label: 'Students Directory' },
  { key: 'attendance', label: 'Student Attendance' },
  { key: 'timetable', label: 'Time Table' },
  { key: 'exams', label: 'Exams & Results' },
  { key: 'fees', label: 'Fee Records & Verification' },
  { key: 'leaves', label: 'Student Leaves' },
  { key: 'notifications', label: 'Notifications' },
];

export function AdminStudentsPage() {
  const [activeTab, setActiveTab] = useState('directory');

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">Students &amp; Academics Hub</h1>
        <p className="text-xs text-slate-500">
          Manage admissions, daily class attendance, timetables, examinations, fee verification, leaves, and notices
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === tab.key
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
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
      {activeTab === 'fees' && <FeesVerificationTab />}
      {activeTab === 'leaves' && <StudentLeavesTab />}
      {activeTab === 'notifications' && <NotificationsTab />}
    </section>
  );
}
