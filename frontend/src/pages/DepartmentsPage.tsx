import { useState, useEffect } from 'react';
import { get_departments, create_department, update_department, delete_department } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { DepartmentResponse, DepartmentListParams, DepartmentCreate, DepartmentUpdate } from '../types';
export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DepartmentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartmentResponse | null>(null);
  const [form, setForm] = useState<DepartmentCreate>({ name: '', code: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { loadDepartments(); }, [filters, page]);
  const loadDepartments = async () => {
    setLoading(true);
    try { const res = await get_departments({ ...filters, page, page_size: 20 }); setDepartments(res.items); setTotal(res.total); setTotalPages(res.total_pages); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300);
    setDebounce(t);
  };
  const handleCreate = () => { setEditingDept(null); setForm({ name: '', code: '', is_active: true }); setShowModal(true); };
  const handleEdit = (dept: DepartmentResponse) => {
    setEditingDept(dept);
    setForm({ name: dept.name, code: dept.code, description: dept.description, floor: dept.floor, phone_extension: dept.phone_extension, is_active: dept.is_active });
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this department?')) return;
    try { await delete_department(id); setToast('Department deleted'); loadDepartments(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingDept) { await update_department(editingDept.id, form as DepartmentUpdate); setToast('Department updated'); }
      else { await create_department(form); setToast('Department created'); }
      setShowModal(false); loadDepartments();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const columns: Column<DepartmentResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'floor', header: 'Floor', render: v => v || '-' },
    { key: 'patient_count', header: 'Patients' },
    { key: 'staff_count', header: 'Staff' },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => handleEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Departments</h1><button className="btn btn-primary" onClick={handleCreate}>+ Add Department</button></div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => { setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })); setPage(1); }}>
          <option value="">All Status</option><option value="true">Active</option><option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={departments} columns={columns} keyField="id" />}
        <div className="pagination">
          <span className="pagination-info">Showing {departments.length} of {total}</span>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editingDept ? 'Edit Department' : 'Add Department'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Code</label><input className="form-input" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Floor</label><input className="form-input" value={form.floor || ''} onChange={e => setForm(f => ({ ...f, floor: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Phone Extension</label><input className="form-input" value={form.phone_extension || ''} onChange={e => setForm(f => ({ ...f, phone_extension: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} /><span>Active</span></label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}