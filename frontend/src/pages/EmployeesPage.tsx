import { useState, useEffect } from 'react';
import { get_employees, get_departments, create_employee, update_employee, delete_employee } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { EmployeeResponse, EmployeeListParams, EmployeeCreateRequest, EmployeeUpdateRequest, DepartmentResponse, EmployeeStatus, Role } from '../types';
import { EMPLOYEE_STATUS_OPTIONS, ROLE_OPTIONS } from '../types';
function getRolePillClass(role: Role): string {
  switch (role) {
    case 'employee': return 'pill pill-blue';
    case 'manager': return 'pill pill-purple';
    case 'hr_admin': return 'pill pill-indigo';
    case 'system_admin': return 'pill pill-danger';
    default: return 'pill pill-gray';
  }
}
function getStatusPillClass(status: EmployeeStatus): string {
  return status === 'active' ? 'pill pill-success' : 'pill pill-gray';
}
export default function EmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EmployeeListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeResponse | null>(null);
  const [createForm, setCreateForm] = useState<EmployeeCreateRequest>({
    email: '', password: '', first_name: '', last_name: '', department_id: '', role: 'employee'
  });
  const [editForm, setEditForm] = useState<EmployeeUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async (params: EmployeeListParams) => {
    try {
      setLoading(true);
      const [empRes, deptRes] = await Promise.all([
        get_employees({ ...params, page }),
        get_departments({ page_size: 100 })
      ]);
      setEmployees(empRes.items);
      setTotal(empRes.total);
      setTotalPages(empRes.total_pages);
      setDepartments(deptRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters({ ...filters, search: value });
      setPage(1);
    }, 300);
    setDebounce(timer);
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await create_employee(createForm);
      setShowCreateModal(false);
      setCreateForm({ email: '', password: '', first_name: '', last_name: '', department_id: '', role: 'employee' });
      loadData(filters);
      setToast({ type: 'success', message: 'Employee created!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) return;
    setSaving(true);
    try {
      await update_employee(selectedEmployee.id, editForm);
      setShowEditModal(false);
      setSelectedEmployee(null);
      loadData(filters);
      setToast({ type: 'success', message: 'Employee updated!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handleDelete = async (emp: EmployeeResponse) => {
    if (!window.confirm(`Delete ${emp.first_name} ${emp.last_name}?`)) return;
    try {
      await delete_employee(emp.id);
      loadData(filters);
      setToast({ type: 'success', message: 'Employee deleted!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = (emp: EmployeeResponse) => {
    setSelectedEmployee(emp);
    setEditForm({
      first_name: emp.first_name,
      last_name: emp.last_name,
      department_id: emp.department_id,
      role: emp.role,
      phone: emp.phone,
      status: emp.status
    });
    setShowEditModal(true);
  };
  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_number', header: 'Employee #' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'department_name', header: 'Department' },
    { key: 'role', header: 'Role', render: (v) => <span className={getRolePillClass(v as Role)}>{v as string}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusPillClass(v as EmployeeStatus)}>{v as string}</span> },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1>Employees ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Employee</button>
      </div>
      <div className="filters">
        <div className="form-group">
          <label>Search</label>
          <input
            type="text"
            placeholder="Search..."
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Department</label>
          <select
            value={filters.department_id || ''}
            onChange={(e) => { setFilters({ ...filters, department_id: e.target.value || undefined }); setPage(1); }}
          >
            <option value="">All</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => { setFilters({ ...filters, status: e.target.value || undefined }); setPage(1); }}
          >
            <option value="">All</option>
            {EMPLOYEE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={employees} columns={columns} keyField="id" />}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Employee</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Email *</label>
                <input type="email" required value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Password *</label>
                <input type="password" required minLength={8} value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
              </div>
              <div className="form-group">
                <label>First Name *</label>
                <input type="text" required value={createForm.first_name} onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Last Name *</label>
                <input type="text" required value={createForm.last_name} onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Department *</label>
                <select required value={createForm.department_id} onChange={(e) => setCreateForm({ ...createForm, department_id: e.target.value })}>
                  <option value="">Select...</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Role *</label>
                <select required value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as Role })}>
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input type="text" value={createForm.phone || ''} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label>Hire Date</label>
                <input type="date" value={createForm.hire_date || ''} onChange={(e) => setCreateForm({ ...createForm, hire_date: e.target.value || null })} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && selectedEmployee && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Employee</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label>First Name *</label>
                <input type="text" required value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Last Name *</label>
                <input type="text" required value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Department *</label>
                <select required value={editForm.department_id || ''} onChange={(e) => setEditForm({ ...editForm, department_id: e.target.value })}>
                  <option value="">Select...</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Role *</label>
                <select required value={editForm.role || ''} onChange={(e) => setEditForm({ ...editForm, role: e.target.value as Role })}>
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input type="text" value={editForm.phone || ''} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label>Status *</label>
                <select required value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as EmployeeStatus })}>
                  {EMPLOYEE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}