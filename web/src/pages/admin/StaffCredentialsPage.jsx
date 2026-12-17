import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Pencil, Power, Search } from 'lucide-react';
import { adminApi } from '../../api/adminApi.js';
import { employeeApi } from '../../api/employeeApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';
import { PasswordGeneratorInput } from '../../components/PasswordGeneratorInput.jsx';
import { CredentialsIssuedModal } from '../../components/CredentialsIssuedModal.jsx';

export function StaffCredentialsPage() {
  const [staffList, setStaffList] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Reset Password Modal
  const [pwTarget, setPwTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [notifyByEmail, setNotifyByEmail] = useState(true);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');

  // Edit Staff ID Modal
  const [idTarget, setIdTarget] = useState(null);
  const [nextStaffId, setNextStaffId] = useState('');
  const [idSaving, setIdSaving] = useState(false);
  const [idError, setIdError] = useState('');
  const [issuedCreds, setIssuedCreds] = useState(null);

  const loadCredentials = useCallback(async (searchTerm = '') => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listStaffCredentials(
        searchTerm.trim() ? { search: searchTerm.trim() } : {}
      );
      setStaffList(res.data?.staff || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch staff credentials.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCredentials();
  }, [loadCredentials]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadCredentials(search);
  };

  const openResetPasswordModal = (staff) => {
    setPwTarget(staff);
    setNewPassword('');
    setConfirmPassword('');
    setNotifyByEmail(true);
    setPwError('');
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirm password do not match.');
      return;
    }

    setPwSaving(true);
    setNotice('');
    try {
      const targetStaff = pwTarget;
      const issuedPassword = newPassword;
      const res = await adminApi.resetStaffPassword(targetStaff.id, {
        newPassword: issuedPassword,
        notifyByEmail,
      });
      setNotice(
        `Password reset for ${targetStaff.firstName} ${targetStaff.lastName}. ${res.data?.emailStatusMessage || ''}`
      );
      setPwTarget(null);
      setIssuedCreds({
        name: `${targetStaff.firstName} ${targetStaff.lastName}`.trim(),
        subtitle: `${targetStaff.department?.name || 'Staff'} • ${targetStaff.employeeRole}`,
        userId: targetStaff.staffId,
        email: targetStaff.email,
        password: issuedPassword,
      });
    } catch (err) {
      setPwError(extractApiError(err, 'Unable to reset password.'));
    } finally {
      setPwSaving(false);
    }
  };

  const openEditIdModal = (staff) => {
    setIdTarget(staff);
    setNextStaffId(staff.staffId);
    setIdError('');
  };

  const handleUpdateStaffId = async (e) => {
    e.preventDefault();
    setIdError('');
    setIdSaving(true);
    setNotice('');
    try {
      await adminApi.updateStaffId(idTarget.id, { staffId: nextStaffId });
      setNotice(`Updated Staff ID to ${nextStaffId}.`);
      setIdTarget(null);
      await loadCredentials(search);
    } catch (err) {
      setIdError(extractApiError(err, 'Unable to update Staff ID.'));
    } finally {
      setIdSaving(false);
    }
  };

  const handleVerifyAccount = async (staff) => {
    setError('');
    setNotice('');
    try {
      await adminApi.verifyStaffAccount(staff.id);
      setNotice(`Verified account for ${staff.firstName} ${staff.lastName}.`);
      await loadCredentials(search);
    } catch (err) {
      setError(extractApiError(err, 'Failed to verify staff account.'));
    }
  };

  const handleToggleStatus = async (staff) => {
    setError('');
    setNotice('');
    try {
      await employeeApi.toggleEmployeeStatus(staff.id, !staff.isActive);
      setNotice(
        `${staff.firstName} ${staff.lastName} ${!staff.isActive ? 'activated' : 'deactivated'}.`
      );
      await loadCredentials(search);
    } catch (err) {
      setError(extractApiError(err, 'Failed to toggle status.'));
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-[#0B2545]">Staff ID & Password</h1>
        <p className="text-xs text-slate-500">
          Manage staff login IDs, account verification, active status, and password resets
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#85662D]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff ID, name, or email..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs focus:border-[#C5A059] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg border border-[#E5E9F2] bg-white px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
        >
          Search
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-[#FAF6EC] text-[#0B2545]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Staff ID</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Name</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Email</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Verified</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Active</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Loading staff accounts...
                  </td>
                </tr>
              ) : staffList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No staff accounts found.
                  </td>
                </tr>
              ) : (
                staffList.map((staff) => (
                  <tr key={staff.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {staff.staffId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {staff.firstName} {staff.lastName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{staff.email}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={staff.isVerified ? 'Verified' : 'Pending'}
                        tone={staff.isVerified ? 'success' : 'warning'}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={staff.isActive ? 'Active' : 'Inactive'}
                        tone={staff.isActive ? 'success' : 'danger'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openResetPasswordModal(staff)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E9F2] px-2.5 py-1 text-[11px] font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
                        >
                          <KeyRound className="h-3 w-3" /> Reset Password
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditIdModal(staff)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E9F2] px-2.5 py-1 text-[11px] font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
                        >
                          <Pencil className="h-3 w-3" /> Edit Staff ID
                        </button>
                        {!staff.isVerified && (
                          <button
                            type="button"
                            onClick={() => handleVerifyAccount(staff)}
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Verify Account
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(staff)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E9F2] px-2.5 py-1 text-[11px] font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
                        >
                          <Power className="h-3 w-3" />{' '}
                          {staff.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reset Password Modal */}
      <ModalShell
        isOpen={Boolean(pwTarget)}
        onClose={() => setPwTarget(null)}
        title="Reset Staff Password"
        subtitle={pwTarget ? `${pwTarget.firstName} ${pwTarget.lastName} (${pwTarget.staffId})` : ''}
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          {pwError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {pwError}
            </div>
          )}

          <PasswordGeneratorInput
            label="New Password * (min 8 chars, uppercase, lowercase & number)"
            value={newPassword}
            onChange={setNewPassword}
            onGenerated={(generated) => setConfirmPassword(generated)}
            minLength={8}
            placeholder="Min 8 characters"
          />

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Confirm Password *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={notifyByEmail}
              onChange={(e) => setNotifyByEmail(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Send email notification to staff member</span>
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setPwTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pwSaving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {pwSaving ? 'Updating...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Edit Staff ID Modal */}
      <ModalShell
        isOpen={Boolean(idTarget)}
        onClose={() => setIdTarget(null)}
        title="Edit Staff ID"
        subtitle={idTarget ? `${idTarget.firstName} ${idTarget.lastName}` : ''}
      >
        <form onSubmit={handleUpdateStaffId} className="space-y-4">
          {idError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {idError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Staff ID *</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={40}
              value={nextStaffId}
              onChange={(e) => setNextStaffId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-[#C5A059] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setIdTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={idSaving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {idSaving ? 'Saving...' : 'Update Staff ID'}
            </button>
          </div>
        </form>
      </ModalShell>
      <CredentialsIssuedModal
        isOpen={Boolean(issuedCreds)}
        onClose={() => setIssuedCreds(null)}
        title="New Staff Login Credentials Ready"
        name={issuedCreds?.name}
        subtitle={issuedCreds?.subtitle}
        userId={issuedCreds?.userId}
        email={issuedCreds?.email}
        password={issuedCreds?.password}
      />
    </section>
  );
}
