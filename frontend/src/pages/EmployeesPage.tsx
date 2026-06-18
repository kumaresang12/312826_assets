import { useState, useEffect } from 'react';
import { list_employees, create_employee, update_employee, delete_employee } from '../api-client';
import type { EmployeeResponse, EmployeeCreate, EmployeeUpdate, EmployeeListParams } from '../types';
import { ROLE_OPTIONS, EMPLOYEE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function EmployeesPage() {
  const [items, setItems] = useState<EmployeeResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EmployeeListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<EmployeeResponse | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [createForm, setCreateForm] = useState<EmployeeCreate>({ email: '', full_name: '', department: '', role: 'employee', hire_date: '' });
  const [editForm, setEditForm] = useState<EmployeeUpdate>({});
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (p: EmployeeListParams, pg: number) => {
    setLoading(true);
    try {
      const res = await list_employees({ ...p, page: pg, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters, 1); }, [filters]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearch = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined }));
    }, 300));
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_employee(createForm);
      showToast('Employee created', 'success');
      setShowCreate(false);
      setCreateForm({ email: '', full_name: '', department: '', role: 'employee', hire_date: '' });
      loadData(filters, page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_employee(editItem.id, editForm);
      showToast('Employee updated', 'success');
      setEditItem(null);
      loadData(filters, page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this employee?')) return;
    try {
      await delete_employee(id);
      showToast('Employee deleted', 'success');
      loadData(filters, page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openEdit = (item: EmployeeResponse) => {
    setEditItem(item);
    setEditForm({ full_name: item.full_name, department: item.department, role: item.role, manager_id: item.manager_id, phone: item.phone, status: item.status });
  };

  const columns: Column<EmployeeResponse>[] = [
    { key: 'full_name', header: 'Full Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill pill-${v === 'admin' ? 'purple' : v === 'manager' ? 'info' : 'gray'}`}>{String(v)}</span> },
    { key: 'manager_name', header: 'Manager', render: (v) => v || '-' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v === 'active' ? 'success' : 'gray'}`}>{String(v)}</span> },
    { key: 'hire_date', header: 'Hire Date', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Employee</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or email" value={searchInput} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input className="filter-input" placeholder="Department" value={filters.department || ''} onChange={e => setFilters(f => ({ ...f, department: e.target.value || undefined }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="filter-select" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as typeof filters.role || undefined }))}>
            <option value="">All</option>
            {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof filters.status || undefined }))}>
            <option value="">All</option>
            {EMPLOYEE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={() => { setFilters({}); setSearchInput(''); }}>Clear</button>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={items} columns={columns} keyField="id" />}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => loadData(filters, page - 1)}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(Math.max(0, page - 3), Math.min(totalPages, page + 2)).map(p => (
              <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => loadData(filters, p)}>{p}</button>
            ))}
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => loadData(filters, page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add Employee</span><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Full Name</label><input className="form-input" value={createForm.full_name} onChange={e => setCreateForm(f => ({ ...f, full_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Department</label><input className="form-input" value={createForm.department} onChange={e => setCreateForm(f => ({ ...f, department: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Role</label><select className="form-select" value={createForm.role} onChange={e => setCreateForm(f => ({ ...f, role: e.target.value as typeof createForm.role }))}>{ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={createForm.phone || ''} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label required">Hire Date</label><input className="form-input" type="date" value={createForm.hire_date} onChange={e => setCreateForm(f => ({ ...f, hire_date: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleCreate}>{submitting ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Employee</span><button className="modal-close" onClick={() => setEditItem(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Full Name</label><input className="form-input" value={editForm.full_name || ''} onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Department</label><input className="form-input" value={editForm.department || ''} onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Role</label><select className="form-select" value={editForm.role || ''} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as typeof editForm.role }))}>{ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as typeof editForm.status }))}>{EMPLOYEE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleEdit}>{submitting ? 'Saving...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}