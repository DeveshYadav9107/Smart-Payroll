import { useEffect, useState } from 'react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

export function StudentExamsPage() {
  const [activeTab, setActiveTab] = useState('schedules');
  const [data, setData] = useState({ schedules: [], results: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    studentApi
      .getExams()
      .then((res) => {
        if (active) setData(res.data || { schedules: [], results: [], summary: {} });
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to fetch examinations.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const schedules = data.schedules || [];
  const results = data.results || [];
  const summary = data.summary || {};

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-[#0B2545]">Examination</h1>
        <p className="text-xs text-slate-500">
          View upcoming exam schedules and published marksheets
        </p>
      </div>

      <div className="flex gap-1 rounded-xl border border-[#E5E9F2] bg-white p-1 shadow-xs sm:w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('schedules')}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
            activeTab === 'schedules'
              ? 'bg-[#0B2545] text-[#E3C68A]'
              : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
          }`}
        >
          Exam Schedule
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('results')}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
            activeTab === 'results'
              ? 'bg-[#0B2545] text-[#E3C68A]'
              : 'text-slate-600 hover:bg-[#FAF6EC] hover:text-[#0B2545]'
          }`}
        >
          Results
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {activeTab === 'schedules' && (
        <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-[#FAF6EC] text-[#0B2545]">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Exam Name</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Subject</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Time</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Max Marks</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Room</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                      Loading exam schedule...
                    </td>
                  </tr>
                ) : schedules.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                      No exam schedules published yet.
                    </td>
                  </tr>
                ) : (
                  schedules.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">{s.examName}</td>
                      <td className="px-4 py-3 text-slate-800">{s.subject}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {new Date(s.examDate).toLocaleDateString(undefined, { timeZone: 'UTC' })}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700">
                        {s.startTime} - {s.endTime}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{s.maxMarks}</td>
                      <td className="px-4 py-3 text-slate-600">{s.roomNumber || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'results' && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#0B2545] bg-white p-4 shadow-xs">
              <p className="text-xs text-slate-500">Exams Graded</p>
              <p className="mt-1 text-2xl font-bold text-[#0B2545]">
                {summary.totalExamsWithResults ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#0B2545] bg-white p-4 shadow-xs">
              <p className="text-xs text-slate-500">Total Marks</p>
              <p className="mt-1 text-2xl font-bold text-[#0B2545]">
                {summary.totalMarksObtained ?? 0} / {summary.totalMaxMarks ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E9F2] border-l-4 border-l-[#C5A059] bg-white p-4 shadow-xs">
              <p className="text-xs text-slate-500">Overall Percentage</p>
              <p className="mt-1 text-2xl font-bold text-[#85662D]">
                {summary.overallPercentage ?? 0}%
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#FAF6EC] text-[#0B2545]">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Exam Name</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Subject</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Marks Obtained</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Max Marks</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Grade</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                        No results published yet.
                      </td>
                    </tr>
                  ) : (
                    results.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {r.examSchedule?.examName}
                        </td>
                        <td className="px-4 py-3 text-slate-800">{r.examSchedule?.subject}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {r.marksObtained}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{r.maxMarks}</td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            label={r.grade || '—'}
                            tone={r.grade === 'F' ? 'danger' : 'success'}
                          />
                        </td>
                        <td className="px-4 py-3 text-slate-600">{r.remarks || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
