import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_employees, create_employee, update_employee, delete_employee } from '../api-client';
import type { EmployeeResponse, EmployeeCreate, EmployeeUpdate, EmployeeListParams } from '../types';
export default function EmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [allEmployees, setAllEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<EmployeeListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeResponse | null>(null);
  const [form, setForm] = useState<EmployeeCreate>({
    email: '', first_name: '', last_name: '', department: '', is_active: true
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { loadAllEmployees(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  async function loadData() {
    setLoading(true);
    try {
      const res = await list_employees({ ...filters, page, page_size: 20 });
      setEmployees(res.items);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }
  async function loadAllEmployees() {
    try {
      const res = await list_employees({ page_size: 100 });
      setAllEmployees(res.items);
    } catch (e) { console.error(e); }
  }
  function handleSearch(value: string) {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300));
  }
  function handleDepartment(value: string) {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, department: value || undefined })); setPage(1); }, 300));
  }
  function openCreate() {
    setEditingEmployee(null);
    setForm({ email: '', first_name: '', last_name: '', department: '', is_active: true });
    setShowModal(true);
  }
  function openEdit(emp: EmployeeResponse) {
    setEditingEmployee(emp);
    setForm({
      email: emp.email,
      first_name: emp.first_name,
      last_name: emp.last_name,
      department: emp.department,
      manager_id: emp.manager_id,
      is_approver: emp.is_approver,
      is_finance: emp.is_finance,
      is_active: emp.is_active
    });
    setShowModal(true);
  }
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingEmployee) {
        const updateData: EmployeeUpdate = {
          email: form.email,
          first_name: form.first_name,
          last_name: form.last_name,
          department: form.department,
          manager_id: form.manager_id,
          is_approver: form.is_approver,
          is_finance: form.is_finance,
          is_active: form.is_active
        };
        const updated = await update_employee(editingEmployee.id, updateData);
        setEmployees(prev => prev.map(emp => emp.id === updated.id ? updated : emp));
        setToast('Employee updated');
      } else {
        const created = await create_employee(form);
        setEmployees(prev => [created, ...prev]);
        setToast('Employee created');
      }
      setShowModal(false);
      loadAllEmployees();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  }
  async function handleDelete(id: string) {
    if (!window.confirm('Delete this employee?')) return;
    try {
      await delete_employee(id);
      setEmployees(prev => prev.filter(emp => emp.id !== id));
      setToast('Employee deleted');
    } catch (e) { setToast((e as Error).message); }
  }
  const columns: Column<EmployeeResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'manager_name', header: 'Manager', render: v => v || '-' },
    { key: 'is_approver', header: 'Approver', render: v => v ? <span className="pill pill-blue">Approver</span> : null },
    { key: 'is_finance', header: 'Finance', render: v => v ? <span className="pill pill-blue">Finance</span> : null },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> }
  ];
  if (loading && employees.length === 0) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Employee</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Search</label>
            <input type="text" placeholder="Search by name..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>Department</label>
            <input type="text" placeholder="Filter by department..." onChange={e => handleDepartment(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>Status</label>
            <select value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' }))}>
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>
        {employees.length === 0 ? (
          <div className="empty-state">
            <p>No employees found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Add First Employee</button>
          </div>
        ) : (
          <>
            <DataTable data={employees} columns={columns} actions={(row) => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
              </>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingEmployee ? 'Edit Employee' : 'New Employee'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Email *</label>
                  <input type="email" required maxLength={255} value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>First Name *</label>
                  <input type="text" required maxLength={100} value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Last Name *</label>
                  <input type="text" required maxLength={100} value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Department *</label>
                  <input type="text" required maxLength={100} value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Manager</label>
                  <select value={form.manager_id || ''} onChange={e => setForm(f => ({ ...f, manager_id: e.target.value || null }))}>
                    <option value="">No manager</option>
                    {allEmployees.filter(emp => emp.id !== editingEmployee?.id).map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={form.is_approver ?? false} onChange={e => setForm(f => ({ ...f, is_approver: e.target.checked }))} />
                    Is Approver
                  </label>
                </div>
                <div className="form-group">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={form.is_finance ?? false} onChange={e => setForm(f => ({ ...f, is_finance: e.target.checked }))} />
                    Is Finance
                  </label>
                </div>
                <div className="form-group">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (editingEmployee ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}