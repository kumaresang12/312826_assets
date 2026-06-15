import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_departments, get_department, create_department, update_department, delete_department } from '../api-client';
import type { DepartmentResponse, DepartmentCreateRequest, DepartmentUpdateRequest, DepartmentListParams } from '../types';
import { DEPARTMENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
export default function DepartmentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<DepartmentResponse[]>([]);
  const [selected, setSelected] = useState<DepartmentResponse | null>(null);
  const [filters, setFilters] = useState<DepartmentListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ total: 0, page: 1, page_size: 20, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [form, setForm] = useState<DepartmentCreateRequest>({ name: '', code: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_departments(filters);
        setItems(res.items);
        setMeta(res.meta);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  useEffect(() => {
    if (id) {
      get_department(id).then(setSelected).catch(e => setToast((e as Error).message));
    } else { setSelected(null); }
  }, [id]);
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_department(form);
      setModal(null);
      setFilters({ ...filters });
      setToast('Department created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const data: DepartmentUpdateRequest = { name: form.name, code: form.code, description: form.description };
      await update_department(selected.id, data);
      setModal(null);
      setFilters({ ...filters });
      setToast('Department updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (item: DepartmentResponse) => {
    if (!window.confirm(`Delete ${item.name}?`)) return;
    try {
      await delete_department(item.id);
      setFilters({ ...filters });
      setToast('Department deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: DepartmentResponse) => {
    setSelected(item);
    setForm({ name: item.name, code: item.code, description: item.description });
    setModal('edit');
  };
  const columns = [
    { key: 'name' as keyof DepartmentResponse, header: 'Name' },
    { key: 'code' as keyof DepartmentResponse, header: 'Code', render: (v: unknown) => <span className="badge badge-neutral">{String(v)}</span> },
    { key: 'student_count' as keyof DepartmentResponse, header: 'Students' },
    { key: 'course_count' as keyof DepartmentResponse, header: 'Courses' },
    { key: 'status' as keyof DepartmentResponse, header: 'Status', render: (v: unknown) => <span className={`badge ${v === 'active' ? 'badge-success' : 'badge-neutral'}`}>{String(v)}</span> },
    { key: 'id' as keyof DepartmentResponse, header: 'Actions', render: (_: unknown, row: DepartmentResponse) => (
      <div className="action-buttons">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/departments/${row.id}`); }}>View</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>Delete</button>
      </div>
    )}
  ];
  if (selected && !modal) {
    return (
      <>
        <div className="topbar">
          <div>
            <h1 className="page-title">{selected.name}</h1>
            <p className="page-subtitle">Code: {selected.code}</p>
          </div>
          <div className="topbar-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/departments')}>Back</button>
            <button className="btn btn-primary" onClick={() => openEdit(selected)}>Edit</button>
          </div>
        </div>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`badge ${selected.status === 'active' ? 'badge-success' : 'badge-neutral'}`}>{selected.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Head</div><div className="detail-value">{selected.head_user_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Students</div><div className="detail-value">{selected.student_count}</div></div>
            <div className="detail-item"><div className="detail-label">Courses</div><div className="detail-value">{selected.course_count}</div></div>
            <div className="detail-item"><div className="detail-label">Faculty</div><div className="detail-value">{selected.faculty_count}</div></div>
            <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{selected.description || '-'}</div></div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="topbar">
        <div>
          <h1 className="page-title">Departments</h1>
          <p className="page-subtitle">Manage academic departments</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ name: '', code: '' }); setModal('create'); }}>+ Add Department</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as DepartmentListParams['status'] || undefined, page: 1 })}>
            <option value="">All</option>
            {DEPARTMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : <DataTable data={items} columns={columns} emptyMessage="No departments found" />}
        {meta.total_pages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Page {meta.page} of {meta.total_pages}</div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={meta.page === 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>←</button>
              <button className="page-btn" disabled={meta.page === meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>→</button>
            </div>
          </div>
        )}
      </div>
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modal === 'create' ? 'Add Department' : 'Edit Department'}</h2>
              <button className="modal-close" onClick={() => setModal(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Code</label>
              <input className="form-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={modal === 'create' ? handleCreate : handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : modal === 'create' ? 'Create' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}