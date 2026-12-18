import { useCallback, useEffect, useMemo, useState } from 'react';
import { Camera, MagnifyingGlass, PencilSimple, Plus, Power, Trash } from '@phosphor-icons/react';
import { adminApi } from '../../api/adminApi.js';
import { employeeApi } from '../../api/employeeApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { ModalShell } from '../../components/ModalShell.jsx';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { PasswordGeneratorInput } from '../../components/PasswordGeneratorInput.jsx';
import { CredentialsIssuedModal } from '../../components/CredentialsIssuedModal.jsx';

const EMPLOYEE_ROLES = [
  'TEACHER',
  'ACCOUNTANT',
  'LIBRARIAN',
  'CLERK',
  'SUPPORT_STAFF',
  'OTHER',
];

function createEmptyEmployeeForm(defaultDepartmentId = '') {
  return {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    gender: '',
    dateOfBirth: '',
    emergencyContact: '',
    address: '',
    password: '',
    staffId: '',
    departmentId: defaultDepartmentId,
    employeeRole: 'TEACHER',
    designation: '',
    dateOfJoining: new Date().toISOString().slice(0, 10),
    bankName: '',
    bankAccountNo: '',
    ifscCode: '',
    panNumber: '',
    baseSalary: 0,
    hra: 0,
    allowances: 0,
    pfDeduction: 0,
    taxDeduction: 0,
  };
}

function toInputDate(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

function formatMoney(value) {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function EmployeesPage({ embedded = false } = {}) {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [form, setForm] = useState(() => createEmptyEmployeeForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [issuedCreds, setIssuedCreds] = useState(null);

  const loadDepartments = useCallback(async () => {
    try {
      const res = await adminApi.listDepartments();
      setDepartments(res.data?.departments || []);
    } catch (_err) {
      // Handled gracefully if departments fail to load.
    }
  }, []);

  const loadEmployees = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      setError('');
      try {
        const params = {
          page: targetPage,
          limit: 10,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(departmentFilter ? { departmentId: departmentFilter } : {}),
          ...(roleFilter ? { employeeRole: roleFilter } : {}),
          ...(statusFilter ? { isActive: statusFilter } : {}),
        };
        const res = await employeeApi.listEmployees(params);
        setEmployees(res.data?.employees || []);
        setPagination(res.data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
      } catch (err) {
        setError(extractApiError(err, 'Failed to fetch employees.'));
      } finally {
        setLoading(false);
      }
    },
    [page, search, departmentFilter, roleFilter, statusFilter]
  );

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    loadEmployees(page);
  }, [loadEmployees, page]);

  const salaryPreview = useMemo(() => {
    const base = Number(form.baseSalary) || 0;
    const hra = Number(form.hra) || 0;
    const allowances = Number(form.allowances) || 0;
    const pf = Number(form.pfDeduction) || 0;
    const tax = Number(form.taxDeduction) || 0;
    const gross = base + hra + allowances;
    const net = Math.max(0, gross - pf - tax);
    return { gross, net };
  }, [form.baseSalary, form.hra, form.allowances, form.pfDeduction, form.taxDeduction]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    if (page !== 1) {
      setPage(1);
    } else {
      loadEmployees(1);
    }
  };

  const openAddModal = () => {
    setEditingEmployee(null);
    setForm(createEmptyEmployeeForm(departments[0]?.id || ''));
    setPhotoFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = async (emp) => {
    setFormError('');
    setPhotoFile(null);
    setEditingEmployee(emp);
    setForm({
      firstName: emp.firstName || '',
      lastName: emp.lastName || '',
      email: emp.email || '',
      phone: emp.phone || '',
      gender: emp.gender || '',
      dateOfBirth: toInputDate(emp.dateOfBirth),
      emergencyContact: emp.emergencyContact || '',
      address: emp.address || '',
      password: '',
      staffId: emp.staffId || '',
      departmentId: emp.departmentId || '',
      employeeRole: emp.employeeRole || 'TEACHER',
      designation: emp.designation || '',
      dateOfJoining: toInputDate(emp.dateOfJoining),
      bankName: emp.bankName || '',
      bankAccountNo: emp.bankAccountNo || '',
      ifscCode: emp.ifscCode || '',
      panNumber: emp.panNumber || '',
      baseSalary: emp.baseSalary ?? 0,
      hra: emp.hra ?? 0,
      allowances: emp.allowances ?? 0,
      pfDeduction: emp.pfDeduction ?? 0,
      taxDeduction: emp.taxDeduction ?? 0,
    });
    setModalOpen(true);
  };

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    setNotice('');

    try {
      const payload = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        gender: form.gender,
        dateOfBirth: form.dateOfBirth || null,
        emergencyContact: form.emergencyContact,
        address: form.address,
        staffId: form.staffId,
        departmentId: form.departmentId,
        employeeRole: form.employeeRole,
        designation: form.designation,
        dateOfJoining: form.dateOfJoining,
        bankName: form.bankName,
        bankAccountNo: form.bankAccountNo,
        ifscCode: form.ifscCode,
        panNumber: form.panNumber,
        baseSalary: Number(form.baseSalary) || 0,
        hra: Number(form.hra) || 0,
        allowances: Number(form.allowances) || 0,
        pfDeduction: Number(form.pfDeduction) || 0,
        taxDeduction: Number(form.taxDeduction) || 0,
      };

      if (editingEmployee) {
        await employeeApi.updateEmployee(editingEmployee.id, payload);
        if (photoFile) {
          await employeeApi.uploadEmployeePhoto(editingEmployee.id, photoFile);
        }
        setNotice('Employee updated successfully.');
      } else {
        const plainPassword = form.password;
        const res = await employeeApi.createEmployee({ ...payload, password: plainPassword });
        const created = res.data?.employee;
        if (created && photoFile) {
          try {
            await employeeApi.uploadEmployeePhoto(created.id, photoFile);
          } catch {
            // Non-blocking photo upload
          }
        }
        setNotice('Employee added successfully.');
        if (created) {
          setIssuedCreds({
            name: `${created.firstName} ${created.lastName}`.trim(),
            subtitle: `${created.department?.name || 'Staff'} • ${created.employeeRole}`,
            userId: created.staffId,
            email: created.email,
            password: plainPassword,
          });
        }
      }

      setModalOpen(false);
      await loadEmployees(page);
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to save employee.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (emp) => {
    setError('');
    setNotice('');
    try {
      await employeeApi.toggleEmployeeStatus(emp.id, !emp.isActive);
      setNotice(
        `${emp.firstName} ${emp.lastName} ${!emp.isActive ? 'activated' : 'deactivated'}.`
      );
      await loadEmployees(page);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update employee status.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await employeeApi.deleteEmployee(deleteTarget.id);
      setDeleteTarget(null);
      setNotice('Employee deleted successfully.');
      await loadEmployees(page);
    } catch (err) {
      setDeleteError(extractApiError(err, 'Unable to delete employee.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className={`flex flex-wrap items-center gap-3 ${embedded ? 'justify-end' : 'justify-between'}`}>
        {!embedded && (
          <div>
            <h1 className="font-heading text-lg font-bold text-[#0A2240]">Employees</h1>
            <p className="text-xs text-[#64748B]">
              Manage staff profiles, departments, bank details, and salary structures
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A2240] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13345E]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Employee</span>
        </button>
      </div>

      {/* Filters */}
      <form
        onSubmit={handleFilterSubmit}
        className="prestige-card grid gap-2.5 rounded-xl p-3.5 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="relative lg:col-span-2">
          <MagnifyingGlass className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#8C6A22]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, staff ID, email, phone..."
            className="w-full rounded-lg border border-[#E6E8EC] py-2 pr-3 pl-9 text-xs focus:border-[#C89B3C] focus:outline-none"
          />
        </div>

        <select
          value={departmentFilter}
          onChange={(e) => {
            setDepartmentFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-[#C5A059] focus:outline-none"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-[#C5A059] focus:outline-none"
        >
          <option value="">All Roles</option>
          {EMPLOYEE_ROLES.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-[#C5A059] focus:outline-none"
          >
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
          <button
            type="submit"
            className="rounded-lg border border-[#E5E9F2] px-3 py-2 text-xs font-medium text-[#0B2545] hover:border-[#C5A059] hover:bg-[#FAF6EC]"
          >
            Go
          </button>
        </div>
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

      {/* Employees Table */}
      <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-[#FAF6EC] text-[#0B2545]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Staff ID</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Name</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Email</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Department</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Role</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Gross Salary</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    Loading employees...
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    No employees found matching your filters.
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-medium text-slate-800">
                      {emp.staffId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <div className="flex items-center gap-2.5">
                        {emp.photoUrl ? (
                          <img
                            src={emp.photoUrl}
                            alt={emp.firstName}
                            className="h-7 w-7 shrink-0 rounded-full border border-[#DEBF81] object-cover"
                          />
                        ) : (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FAF6EC] text-[10px] font-bold text-[#0B2545]">
                            {(emp.firstName || 'E').charAt(0).toUpperCase()}
                          </span>
                        )}
                        <span>
                          {emp.firstName} {emp.lastName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{emp.email}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {emp.department?.name || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{emp.employeeRole}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {formatMoney(emp.grossSalary)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={emp.isActive ? 'Active' : 'Inactive'}
                        tone={emp.isActive ? 'success' : 'danger'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(emp)}
                          className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                          title="View / Edit Employee"
                        >
                          <PencilSimple className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(emp)}
                          className="rounded-md border border-[#E6E8EC] p-1.5 text-[#0A2240] transition-colors hover:border-[#C89B3C] hover:bg-[#FBF6EA]"
                          title={emp.isActive ? 'Deactivate' : 'Activate'}
                        >
                          <Power className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(emp);
                          }}
                          className="rounded-md border border-[#FECACA] p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                          title="Delete Employee"
                        >
                          <Trash className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[#E5E9F2] bg-[#FAF6EC]/50 px-4 py-2.5 text-xs text-slate-600">
          <span>
            Showing page <strong>{pagination.page}</strong> of{' '}
            <strong>{pagination.totalPages}</strong> ({pagination.total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-slate-300 bg-white px-3 py-1 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Employee Modal */}
      <ModalShell
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEmployee ? `Edit Employee (${editingEmployee.staffId})` : 'Add New Employee'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          {/* Profile Photo Picker / Upload */}
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#E5E9F2] bg-[#FAF6EC]/50 p-3">
            {editingEmployee?.photoUrl ? (
              <img
                src={editingEmployee.photoUrl}
                alt={editingEmployee.firstName}
                className="h-14 w-14 rounded-full border-2 border-[#C5A059] object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#C5A059] bg-[#0B2545] text-sm font-bold text-[#E3C68A]">
                {(form.firstName || editingEmployee?.firstName || 'T').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="flex-1 text-xs">
              <p className="font-semibold text-[#0B2545]">
                Teacher / Staff Profile Photo (Optional)
              </p>
              <p className="text-[11px] text-slate-500">
                Displayed on Student &ldquo;My Teachers&rdquo; directory (PNG/JPEG/WEBP, max 3 MB)
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C5A059] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B2545] hover:bg-[#FAF6EC]">
                  <Camera className="h-3.5 w-3.5 text-[#8C6A22]" weight="duotone" />
                  <span>{photoFile ? photoFile.name : 'Choose Photo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
                {editingEmployee && photoFile && (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={async () => {
                      setUploadingPhoto(true);
                      setFormError('');
                      try {
                        const res = await employeeApi.uploadEmployeePhoto(
                          editingEmployee.id,
                          photoFile
                        );
                        setEditingEmployee(res.data?.employee || editingEmployee);
                        setPhotoFile(null);
                        setNotice('Employee photo updated.');
                        await loadEmployees(page);
                      } catch (err) {
                        setFormError(extractApiError(err, 'Failed to upload photo.'));
                      } finally {
                        setUploadingPhoto(false);
                      }
                    }}
                    className="rounded-lg bg-[#0B2545] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#123663] disabled:opacity-50"
                  >
                    {uploadingPhoto ? 'Uploading...' : 'Upload Now'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Section 1: Basic Info */}
          <div>
            <h3 className="mb-2.5 border-b border-slate-100 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              1. Basic Info
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  First Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.firstName}
                  onChange={updateField('firstName')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Last Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.lastName}
                  onChange={updateField('lastName')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={updateField('email')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={updateField('phone')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Gender</label>
                <select
                  value={form.gender}
                  onChange={updateField('gender')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={updateField('dateOfBirth')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Emergency Contact
                </label>
                <input
                  type="text"
                  value={form.emergencyContact}
                  onChange={updateField('emergencyContact')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={updateField('address')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              {!editingEmployee && (
                <PasswordGeneratorInput
                  label="Initial Password *"
                  value={form.password}
                  onChange={(val) => setForm((prev) => ({ ...prev, password: val }))}
                  minLength={6}
                  placeholder="Min 6 characters"
                />
              )}
            </div>
          </div>

          {/* Section 2: Job & Department */}
          <div>
            <h3 className="mb-2.5 border-b border-slate-100 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              2. Job & Department
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Staff ID (Blank = Auto)
                </label>
                <input
                  type="text"
                  value={form.staffId}
                  onChange={updateField('staffId')}
                  placeholder="Auto via Number Series"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Department *
                </label>
                <select
                  required
                  value={form.departmentId}
                  onChange={updateField('departmentId')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Staff Role *
                </label>
                <select
                  value={form.employeeRole}
                  onChange={updateField('employeeRole')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                >
                  {EMPLOYEE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Designation
                </label>
                <input
                  type="text"
                  value={form.designation}
                  onChange={updateField('designation')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Date of Joining *
                </label>
                <input
                  type="date"
                  required
                  value={form.dateOfJoining}
                  onChange={updateField('dateOfJoining')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Bank & Tax Details */}
          <div>
            <h3 className="mb-2.5 border-b border-slate-100 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              3. Bank & Tax Details
            </h3>
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Bank Name</label>
                <input
                  type="text"
                  value={form.bankName}
                  onChange={updateField('bankName')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Account Number
                </label>
                <input
                  type="text"
                  value={form.bankAccountNo}
                  onChange={updateField('bankAccountNo')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">IFSC Code</label>
                <input
                  type="text"
                  value={form.ifscCode}
                  onChange={updateField('ifscCode')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm uppercase focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">PAN Number</label>
                <input
                  type="text"
                  value={form.panNumber}
                  onChange={updateField('panNumber')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm uppercase focus:border-[#C5A059] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Salary Structure */}
          <div>
            <h3 className="mb-2.5 border-b border-slate-100 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              4. Salary Structure
            </h3>
            <div className="grid gap-3 sm:grid-cols-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Base Salary *
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={form.baseSalary}
                  onChange={updateField('baseSalary')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">HRA</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.hra}
                  onChange={updateField('hra')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Allowances</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.allowances}
                  onChange={updateField('allowances')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  PF Deduction
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.pfDeduction}
                  onChange={updateField('pfDeduction')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tax Deduction
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.taxDeduction}
                  onChange={updateField('taxDeduction')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#C5A059] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-6 rounded-lg border border-[#F2E6CA] bg-[#FAF6EC] px-4 py-2.5 text-xs text-[#0B2545]">
              <span>
                Gross Salary: <strong>{formatMoney(salaryPreview.gross)}</strong>
              </span>
              <span>
                Estimated Net Salary: <strong>{formatMoney(salaryPreview.net)}</strong>
              </span>
            </div>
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
              {saving ? 'Saving...' : editingEmployee ? 'Update Employee' : 'Create Employee'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Employee"
        message={`Are you sure you want to delete ${deleteTarget?.firstName} ${deleteTarget?.lastName} (${deleteTarget?.staffId})?`}
        loading={deleting}
        error={deleteError}
      />

      <CredentialsIssuedModal
        isOpen={Boolean(issuedCreds)}
        onClose={() => setIssuedCreds(null)}
        title="Staff Login Credentials Ready"
        name={issuedCreds?.name}
        subtitle={issuedCreds?.subtitle}
        userId={issuedCreds?.userId}
        email={issuedCreds?.email}
        password={issuedCreds?.password}
      />
    </section>
  );
}
