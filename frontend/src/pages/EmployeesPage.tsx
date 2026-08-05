import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_employees, create_employee, update_employee, delete_employee } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { EmployeeResponse, EmployeeCreate, EmployeeUpdate, EmployeeListParams, OnboardingStatus, Department } from '../types';
import { ONBOARDING_STATUS_OPTIONS, DEPARTMENT_OPTIONS, JOB_LEVEL_OPTIONS, WORK_LOCATION_OPTIONS } from '../types';

export default function EmployeesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<EmployeeListParams>({
    search: '',
    status: (searchParams.get('status') as OnboardingStatus) || undefined,
    department: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeResponse | null>(null);
  const [form, setForm] = useState<EmployeeCreate>({
    first_name: '', last_name: '', email: '', phone: '',
    department: 'engineering', job_title: '', job_level: 'ic',
    start_date: '', manager_name: '', manager_email: '', work_location: 'hybrid'
  });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: EmployeeListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_employees(params);
      setEmployees(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const openCreateModal = () => {
    setEditingEmployee(null);
    setForm({
      first_name: '', last_name: '', email: '', phone: '',
      department: 'engineering', job_title: '', job_level: 'ic',
      start_date: '', manager_name: '', manager_email: '', work_location: 'hybrid'
    });
    setShowModal(true);
  };

  const openEditModal = (emp: EmployeeResponse) => {
    setEditingEmployee(emp);
    setForm({
      first_name: emp.first_name, last_name: emp.last_name, email: emp.email,
      phone: emp.phone || '', department: emp.department, job_title: emp.job_title,
      job_level: emp.job_level, start_date: emp.start_date, manager_name: emp.manager_name,
      manager_email: emp.manager_email || '', work_location: emp.work_location
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingEmployee) {
        const updateData: EmployeeUpdate = { ...form };
        await update_employee(editingEmployee.id, updateData);
        setToast('Employee updated successfully');
      } else {
        await create_employee(form);
        setToast('Employee created successfully');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (emp: EmployeeResponse) => {
    if (!window.confirm(`Delete ${emp.first_name} ${emp.last_name}?`)) return;
    try {
      await delete_employee(emp.id);
      setToast('Employee deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_number', header: 'ID' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'job_title', header: 'Title' },
    { key: 'start_date', header: 'Start Date' },
    { key: 'onboarding_status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'completion_percentage', header: 'Progress', render: (v) => (
      <div>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }}></div></div>
        <div className="progress-text">{v}%</div>
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={(e) => { e.stopPropagation(); openEditModal(row); }} title="Edit">✏️</button>
        <button className="action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Employee</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search by name or email..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: (e.target.value as OnboardingStatus) || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {ONBOARDING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.department || ''} onChange={(e) => setFilters(f => ({ ...f, department: (e.target.value as Department) || undefined, page: 1 }))}>
            <option value="">All Departments</option>
            {DEPARTMENT_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={employees} columns={columns} onRowClick={(row) => navigate(`/employees/${row.id}`)} keyExtractor={(row) => row.id} />
            <div className="pagination">
              <div className="pagination-info">Showing {employees.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={employees.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingEmployee ? 'Edit Employee' : 'Add Employee'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.first_name} onChange={(e) => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.last_name} onChange={(e) => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} disabled={!!editingEmployee} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={form.phone || ''} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Department <span className="required">*</span></label>
                  <select className="form-select" value={form.department} onChange={(e) => setForm(f => ({ ...f, department: e.target.value as Department }))}>
                    {DEPARTMENT_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Job Level</label>
                  <select className="form-select" value={form.job_level || 'ic'} onChange={(e) => setForm(f => ({ ...f, job_level: e.target.value as typeof JOB_LEVEL_OPTIONS[number] }))}>
                    {JOB_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Job Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.job_title} onChange={(e) => setForm(f => ({ ...f, job_title: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.start_date} onChange={(e) => setForm(f => ({ ...f, start_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Work Location</label>
                  <select className="form-select" value={form.work_location || 'hybrid'} onChange={(e) => setForm(f => ({ ...f, work_location: e.target.value as typeof WORK_LOCATION_OPTIONS[number] }))}>
                    {WORK_LOCATION_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Manager Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.manager_name} onChange={(e) => setForm(f => ({ ...f, manager_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Manager Email</label>
                <input type="email" className="form-input" value={form.manager_email || ''} onChange={(e) => setForm(f => ({ ...f, manager_email: e.target.value }))} />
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