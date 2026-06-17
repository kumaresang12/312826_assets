import { useState, useEffect } from 'react';
import { get_departments, get_employees, create_department, update_department, delete_department } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { DepartmentResponse, DepartmentListParams, DepartmentCreateRequest, DepartmentUpdateRequest, EmployeeResponse } from '../types';
export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DepartmentListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDept, setSelectedDept] = useState<DepartmentResponse | null>(null);
  const [createForm, setCreateForm] = useState<DepartmentCreateRequest>({ name: '' });
  const [editForm, setEditForm] = useState<DepartmentUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async (params: DepartmentListParams) => {
    try {
      setLoading(true);
      const [deptRes, empRes] = await Promise.all([
        get_departments({ ...params, page }),
        get_employees({ page_size: 100, status: 'active' })
      ]);
      setDepartments(deptRes.items);
      setTotal(deptRes.total);
      setTotalPages(deptRes.total_pages);
      setEmployees(empRes.items);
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
      await create_department(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '' });
      loadData(filters);
      setToast({ type: 'success', message: 'Department created!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDept) return;
    setSaving(true);
    try {
      await update_department(selectedDept.id, editForm);
      setShowEditModal(false);
      setSelectedDept(null);
      loadData(filters);
      setToast({ type: 'success', message: 'Department updated!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handleDelete = async (dept: DepartmentResponse) => {
    if (!window.confirm(`Delete ${dept.name}?`)) return;
    try {
      await delete_department(dept.id);
      loadData(filters);
      setToast({ type: 'success', message: 'Department deleted!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = (dept: DepartmentResponse) => {
    setSelectedDept(dept);
    setEditForm({
      name: dept.name,
      description: dept.description,
      manager_id: dept.manager_id
    });
    setShowEditModal(true);
  };
  const columns: Column<DepartmentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description', render: (v) => (v as string | null) || '-' },
    { key: 'manager_name', header: 'Manager', render: (v) => (v as string | null) || '-' },
    { key: 'employee_count', header: 'Employees' },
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
        <h1>Departments ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Department</button>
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
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={departments} columns={columns} keyField="id" />}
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
              <h2>Add Department</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Name *</label>
                <input type="text" required value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea rows={3} value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label>Manager</label>
                <select value={createForm.manager_id || ''} onChange={(e) => setCreateForm({ ...createForm, manager_id: e.target.value || null })}>
                  <option value="">None</option>
                  {employees.filter(emp => emp.role === 'manager' || emp.role === 'hr_admin' || emp.role === 'system_admin').map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && selectedDept && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Department</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label>Name *</label>
                <input type="text" required value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea rows={3} value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label>Manager</label>
                <select value={editForm.manager_id || ''} onChange={(e) => setEditForm({ ...editForm, manager_id: e.target.value || null })}>
                  <option value="">None</option>
                  {employees.filter(emp => emp.role === 'manager' || emp.role === 'hr_admin' || emp.role === 'system_admin').map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                  ))}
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