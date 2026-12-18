import { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  Key,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Power,
  Trash,
} from '@phosphor-icons/react';
import { adminApi } from '../../../api/adminApi.js';
import { extractApiError } from '../../../api/authApi.js';
import { StatusBadge } from '../../../components/StatusBadge.jsx';
import { ModalShell } from '../../../components/ModalShell.jsx';
import { ConfirmModal } from '../../../components/ConfirmModal.jsx';
import { PasswordGeneratorInput } from '../../../components/PasswordGeneratorInput.jsx';
import { CredentialsIssuedModal } from '../../../components/CredentialsIssuedModal.jsx';

const EMPTY_FORM = {
  studentCode: '',
  rollNumber: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  className: '',
  section: '',
  academicYear: '2026-2027',
  guardianName: '',
  guardianPhone: '',
  dateOfBirth: '',
  gender: '',
  address: '',
  password: '',
};

export function StudentsDirectoryTab() {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [pwTarget, setPwTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [issuedCreds, setIssuedCreds] = useState(null);

  const loadStudents = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      setError('');
      try {
        const res = await adminApi.listStudents({
          page: targetPage,
          limit: 10,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(classFilter.trim() ? { className: classFilter.trim() } : {}),
          ...(sectionFilter.trim() ? { section: sectionFilter.trim() } : {}),
        });
        setStudents(res.data?.students || []);
        setPagination(res.data?.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        setError(extractApiError(err, 'Failed to fetch students.'));
      } finally {
        setLoading(false);
      }
    },
    [page, search, classFilter, sectionFilter]
  );

  useEffect(() => {
    loadStudents(page);
  }, [loadStudents, page]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setPhotoFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (stu) => {
    setEditing(stu);
    setPhotoFile(null);
    setForm({
      studentCode: stu.studentCode || '',
      rollNumber: stu.rollNumber || '',
      firstName: stu.firstName || '',
      lastName: stu.lastName || '',
      email: stu.email || '',
      phone: stu.phone || '',
      className: stu.className || '',
      section: stu.section || '',
      academicYear: stu.academicYear || '',
      guardianName: stu.guardianName || '',
      guardianPhone: stu.guardianPhone || '',
      dateOfBirth: stu.dateOfBirth ? new Date(stu.dateOfBirth).toISOString().slice(0, 10) : '',
      gender: stu.gender || '',
      address: stu.address || '',
      password: '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const updateField = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    setNotice('');
    try {
      const payload = {
        studentCode: form.studentCode,
        rollNumber: form.rollNumber,
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        className: form.className,
        section: form.section,
        academicYear: form.academicYear,
        guardianName: form.guardianName,
        guardianPhone: form.guardianPhone,
        dateOfBirth: form.dateOfBirth || null,
        gender: form.gender,
        address: form.address,
      };
      if (editing) {
        await adminApi.updateStudent(editing.id, payload);
        if (photoFile) {
          await adminApi.uploadStudentPhoto(editing.id, photoFile);
        }
        setNotice('Student updated.');
      } else {
        const plainPassword = form.password;
        const res = await adminApi.createStudent({ ...payload, password: plainPassword });
        const created = res.data?.student;
        if (created && photoFile) {
          try {
            await adminApi.uploadStudentPhoto(created.id, photoFile);
          } catch {
            // Non-blocking photo upload warning; student account created cleanly
          }
        }
        setNotice('Student created.');
        if (created) {
          setIssuedCreds({
            title: 'Student Login Credentials Ready',
            name: `${created.firstName} ${created.lastName}`.trim(),
            subtitle: `Class ${created.className} - ${created.section}`,
            userId: created.studentCode || created.rollNumber,
            email: created.email,
            password: plainPassword,
          });
        }
      }
      setModalOpen(false);
      await loadStudents(page);
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save student.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (stu) => {
    setError('');
    setNotice('');
    try {
      await adminApi.toggleStudentStatus(stu.id, !stu.isActive);
      setNotice(`${stu.firstName} ${stu.lastName} ${!stu.isActive ? 'activated' : 'deactivated'}.`);
      await loadStudents(page);
    } catch (err) {
      setError(extractApiError(err, 'Failed to toggle student status.'));
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!pwTarget) return;
    setPwError('');
    setPwSaving(true);
    setNotice('');
    try {
      const issuedPassword = newPassword;
      const targetStudent = pwTarget;
      await adminApi.resetStudentPassword(targetStudent.id, issuedPassword);
      setNotice(`Password reset for ${targetStudent.firstName} ${targetStudent.lastName}.`);
      setPwTarget(null);
      setNewPassword('');
      setIssuedCreds({
        title: 'Student Login Credentials Ready',
        name: `${targetStudent.firstName} ${targetStudent.lastName}`.trim(),
        subtitle: `Class ${targetStudent.className} - ${targetStudent.section}`,
        userId: targetStudent.studentCode || targetStudent.rollNumber,
        email: targetStudent.email,
        password: issuedPassword,
      });
    } catch (err) {
      setPwError(extractApiError(err, 'Failed to reset password.'));
    } finally {
      setPwSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await adminApi.deleteStudent(deleteTarget.id);
      setDeleteTarget(null);
      setNotice('Student deleted.');
      await loadStudents(page);
    } catch (err) {
      setDeleteError(extractApiError(err, 'Unable to delete student.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (page !== 1) setPage(1);
            else loadStudents(1);
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative">
            <MagnifyingGlass
              size={16}
              weight="regular"
              className="pointer-events-none absolute top-2.5 left-3 text-[#8C6A22]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, roll #, email..."
              className="rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-[#0A2240]"
            />
          </div>
          <input
            type="text"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            placeholder="Class (e.g. 10)"
            className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0A2240]"
          />
          <input
            type="text"
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            placeholder="Section (e.g. A)"
            className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0A2240]"
          />
          <button
            type="submit"
            className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs font-medium text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
          >
            Filter
          </button>
        </form>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
        >
          <Plus size={16} weight="bold" />
          <span>Add Student</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs text-[#047857]">
          {notice}
        </div>
      )}

      <div className="prestige-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E6E8EC] text-left text-xs">
            <thead className="bg-[#FBF6EA] text-[#0A2240]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Roll # / Code</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Name</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Email</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Class</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Guardian</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    Loading students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    No students found.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3">
                      <p className="font-tabular font-medium text-[#0A2240]">{s.rollNumber}</p>
                      <p className="font-tabular text-[11px] text-slate-500">{s.studentCode}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0A2240]">
                      <div className="flex items-center gap-2.5">
                        {s.photoUrl ? (
                          <img
                            src={s.photoUrl}
                            alt={s.firstName}
                            className="h-7 w-7 shrink-0 rounded-full border border-[#DFB963] object-cover"
                          />
                        ) : (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FBF6EA] text-[10px] font-bold text-[#0A2240]">
                            {(s.firstName || 'S').charAt(0).toUpperCase()}
                          </span>
                        )}
                        <span>
                          {s.firstName} {s.lastName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.email}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {s.className} - {s.section}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {s.guardianName || '—'} {s.guardianPhone ? `(${s.guardianPhone})` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={s.isActive ? 'Active' : 'Inactive'}
                        tone={s.isActive ? 'success' : 'danger'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                          title="Edit Student"
                        >
                          <PencilSimple size={14} weight="regular" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPwTarget(s);
                            setNewPassword('');
                            setPwError('');
                          }}
                          className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                          title="Reset Password"
                        >
                          <Key size={14} weight="regular" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(s)}
                          className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                          title={s.isActive ? 'Deactivate' : 'Activate'}
                        >
                          <Power size={14} weight="regular" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(s);
                          }}
                          className="rounded-md border border-[#FECACA] p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                          title="Delete Student"
                        >
                          <Trash size={14} weight="regular" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#E6E8EC] bg-[#FBF6EA]/50 px-4 py-2.5 text-xs text-slate-600">
          <span>
            Page <strong className="font-tabular">{pagination.page}</strong> of{' '}
            <strong className="font-tabular">{pagination.totalPages}</strong> (
            <span className="font-tabular">{pagination.total}</span> students)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-slate-300 bg-white px-3 py-1 disabled:opacity-50"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Student Modal */}
      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Student (${editing.rollNumber})` : 'Add New Student'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          {/* Profile Photo Picker / Direct Upload */}
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#E6E8EC] bg-[#FBF6EA]/50 p-3">
            {editing?.photoUrl ? (
              <img
                src={editing.photoUrl}
                alt={editing.firstName}
                className="h-14 w-14 rounded-full border-2 border-[#C89B3C] object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#C89B3C] bg-[#0A2240] text-sm font-bold text-[#DFB963]">
                {(form.firstName || editing?.firstName || 'S').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="flex-1 text-xs">
              <p className="font-semibold text-[#0A2240]">Student Profile Photo (Optional)</p>
              <p className="text-[11px] text-slate-500">PNG, JPEG, or WEBP (max 3 MB)</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C89B3C] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0A2240] transition-colors hover:bg-[#FBF6EA]">
                  <Camera size={14} weight="regular" className="text-[#8C6A22]" />
                  <span>{photoFile ? photoFile.name : 'Choose Photo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
                {editing && photoFile && (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={async () => {
                      setUploadingPhoto(true);
                      setFormError('');
                      try {
                        const res = await adminApi.uploadStudentPhoto(editing.id, photoFile);
                        setEditing(res.data?.student || editing);
                        setPhotoFile(null);
                        setNotice('Student photo uploaded.');
                        await loadStudents(page);
                      } catch (err) {
                        setFormError(extractApiError(err, 'Failed to upload student photo.'));
                      } finally {
                        setUploadingPhoto(false);
                      }
                    }}
                    className="rounded-lg bg-[#0A2240] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#13345E] disabled:opacity-50"
                  >
                    {uploadingPhoto ? 'Uploading...' : 'Upload Now'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">First Name *</label>
              <input
                type="text"
                required
                value={form.firstName}
                onChange={updateField('firstName')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Last Name *</label>
              <input
                type="text"
                required
                value={form.lastName}
                onChange={updateField('lastName')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={updateField('email')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Student Code (Blank=Auto)
              </label>
              <input
                type="text"
                value={form.studentCode}
                onChange={updateField('studentCode')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Roll Number (Blank=Auto)
              </label>
              <input
                type="text"
                value={form.rollNumber}
                onChange={updateField('rollNumber')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={updateField('phone')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Class *</label>
              <input
                type="text"
                required
                placeholder="e.g. 10"
                value={form.className}
                onChange={updateField('className')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Section *</label>
              <input
                type="text"
                required
                placeholder="e.g. A"
                value={form.section}
                onChange={updateField('section')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Academic Year *
              </label>
              <input
                type="text"
                required
                value={form.academicYear}
                onChange={updateField('academicYear')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Guardian Name</label>
              <input
                type="text"
                value={form.guardianName}
                onChange={updateField('guardianName')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Guardian Phone</label>
              <input
                type="text"
                value={form.guardianPhone}
                onChange={updateField('guardianPhone')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Gender</label>
              <select
                value={form.gender}
                onChange={updateField('gender')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date of Birth</label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={updateField('dateOfBirth')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={updateField('address')}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            {!editing && (
              <PasswordGeneratorInput
                label="Initial Password *"
                value={form.password}
                onChange={(val) => setForm((p) => ({ ...p, password: val }))}
                minLength={6}
                placeholder="Min 6 characters"
              />
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123663] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing ? 'Update Student' : 'Create Student'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Reset Password Modal */}
      <ModalShell
        isOpen={Boolean(pwTarget)}
        onClose={() => setPwTarget(null)}
        title="Reset Student Password"
        subtitle={pwTarget ? `${pwTarget.firstName} ${pwTarget.lastName} (${pwTarget.rollNumber})` : ''}
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          {pwError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {pwError}
            </div>
          )}
          <PasswordGeneratorInput
            label="New Password * (min 6 chars)"
            value={newPassword}
            onChange={setNewPassword}
            minLength={6}
            placeholder="Min 6 characters"
          />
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
              {pwSaving ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Student"
        message={`Delete ${deleteTarget?.firstName} ${deleteTarget?.lastName} (${deleteTarget?.rollNumber})?`}
        loading={deleting}
        error={deleteError}
      />

      <CredentialsIssuedModal
        isOpen={Boolean(issuedCreds)}
        onClose={() => setIssuedCreds(null)}
        title={issuedCreds?.title || 'Student Login Credentials Ready'}
        name={issuedCreds?.name}
        subtitle={issuedCreds?.subtitle}
        userId={issuedCreds?.userId}
        email={issuedCreds?.email}
        password={issuedCreds?.password}
      />
    </div>
  );
}
