import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_employees, create_employee, update_employee, delete_employee } from '../api-client';
import type { EmployeeResponse, EmployeeCreate, EmployeeUpdate, EmployeeListParams, OnboardingStatus, RolePackage } from '../types';
import { ONBOARDING_STATUS_OPTIONS, ROLE_PACKAGE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function EmployeesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<EmployeeListParams>({
    status: (searchParams.get('status') as OnboardingStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<EmployeeResponse | null>(null);
  const [form, setForm] = useState<EmployeeCreate>({
    first_name: '',
    last_name: '',
    email: '',
    department: '',
    job_title: '',
    manager_name: '',
    start_date: '',
    work_location: '',
    role_package: 'standard_user'
  });
  const [saving, setSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [deptDebounce, setDeptDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: EmployeeListParams) => {
    setLoading(true);
    try {
      const res = await list_employees(params);
      setEmployees(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300));
  };
  const handleDeptChange = (val: string) => {
    if (deptDebounce) clearTimeout(deptDebounce);
    setDeptDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, department: val || undefined, page: 1 }));
    }, 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({
      first_name: '',
      last_name: '',
      email: '',
      department: '',
      job_title: '',
      manager_name: '',
      start_date: '',
      work_location: '',
      role_package: 'standard_user'
    });
    setShowModal(true);
  };
  const openEdit = (item: EmployeeResponse) => {
    setEditItem(item);
    setForm({
      first_name: item.first_name,
      last_name: item.last_name,
      email: item.email,
      department: item.department,
      job_title: item.job_title,
      manager_name: item.manager_name || '',
      start_date: item.start_date,
      work_location: item.work_location || '',
      role_package: item.role_package
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: EmployeeUpdate = { ...form };
        const updated = await update_employee(editItem.id, updateData);
        setEmployees(prev => prev.map(e => e.id === updated.id ? updated : e));
        setToast('Employee updated');
      } else {
        const created = await create_employee(form);
        setEmployees(prev => [created, ...prev]);
        setToast('Employee created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this employee?')) return;
    try {
      await delete_employee(id);
      setEmployees(prev => prev.filter(e => e.id !== id));
      setToast('Employee deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_number', header: 'ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'job_title', header: 'Job Title' },
    { key: 'start_date', header: 'Start Date' },
    { key: 'role_package', header: 'Role', render: (v) => <span className="pill">{String(v).replace('_', ' ')}</span> },
    { key: 'onboarding_status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'day1_readiness_score', header: 'Readiness', render: (v) => (
      <div className="progress-bar" style={{ width: 80 }}>
        <div className="progress-fill" style={{ width: `${v ?? 0}%` }} />
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => navigate(`/employees/${row.id}`)} title="View">👁</button>
        <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Employee</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or email" onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as OnboardingStatus) || undefined, page: 1 }))}>
            <option value="">All</option>
            {ONBOARDING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input className="filter-input" placeholder="Department" onChange={e => handleDeptChange(e.target.value)} />
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state" style={{ color: 'var(--color-error)' }}>{error}</div> : (
          <>
            <DataTable<EmployeeResponse> data={employees} columns={columns} keyField="id" />
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Employee' : 'Add Employee'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Department</label>
                <input className="form-input" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Job Title</label>
                <input className="form-input" value={form.job_title} onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Manager Name</label>
                <input className="form-input" value={form.manager_name || ''} onChange={e => setForm(f => ({ ...f, manager_name: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Start Date</label>
                <input className="form-input" type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Work Location</label>
                <input className="form-input" value={form.work_location || ''} onChange={e => setForm(f => ({ ...f, work_location: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role Package</label>
                <select className="form-select" value={form.role_package} onChange={e => setForm(f => ({ ...f, role_package: e.target.value as RolePackage }))}>
                  {ROLE_PACKAGE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}