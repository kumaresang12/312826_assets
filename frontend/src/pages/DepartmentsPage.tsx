import { useState, useEffect } from 'react';
import { list_departments, create_department, update_department, delete_department } from '../api-client';
import type { DepartmentResponse, DepartmentCreateRequest, DepartmentListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DepartmentListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DepartmentResponse | null>(null);
  const [form, setForm] = useState<DepartmentCreateRequest>({ name: '', code: '' });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_departments(filters);
      setDepartments(res.items);
      setMeta(res.meta);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const handleCreate = async () => {
    try {
      await create_department(form);
      setModalOpen(false);
      setForm({ name: '', code: '' });
      setToast('Department created successfully');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_department(editItem.id, form);
      setEditItem(null);
      setModalOpen(false);
      setToast('Department updated successfully');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this department?')) return;
    try {
      await delete_department(id);
      setToast('Department deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: DepartmentResponse) => {
    setEditItem(item);
    setForm({ name: item.name, code: item.code, description: item.description || '', head_name: item.head_name || '', email: item.email || '', phone: item.phone || '', is_active: item.is_active });
    setModalOpen(true);
  };
  const columns: Column<DepartmentResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'head_name', header: 'Head', render: v => v || '—' },
    { key: 'is_active', header: 'Status', render: v => <span className={`status-badge status-${v ? 'active' : 'inactive'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'student_count', header: 'Students' },
    { key: 'course_count', header: 'Courses' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Departments</h1><p className="page-subtitle">Manage academic departments</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', code: '' }); setModalOpen(true); }}>+ Add Department</button>
      </div>
      <div className="card">
        <div className="filter-bar">
          <input className="form-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          <select className="form-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}>
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        <DataTable data={departments} columns={columns} loading={loading} emptyMessage="No departments found." />
        <div className="pagination">
          <div className="pagination-info">Showing {departments.length} of {meta.total_items}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={meta.page <= 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>Previous</button>
            <span className="pagination-btn active">{meta.page}</span>
            <button className="pagination-btn" disabled={meta.page >= meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit' : 'Add'} Department</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Code *</label><input className="form-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Head Name</label><input className="form-input" value={form.head_name || ''} onChange={e => setForm({ ...form, head_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}