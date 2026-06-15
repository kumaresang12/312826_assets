import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_terms, get_term, create_term, update_term, delete_term } from '../api-client';
import type { TermResponse, TermCreateRequest, TermUpdateRequest, TermListParams } from '../types';
import { TERM_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
export default function TermsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<TermResponse[]>([]);
  const [selected, setSelected] = useState<TermResponse | null>(null);
  const [filters, setFilters] = useState<TermListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ total: 0, page: 1, page_size: 20, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [form, setForm] = useState<TermCreateRequest>({ name: '', start_date: '', end_date: '', academic_year: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_terms(filters);
        setItems(res.items);
        setMeta(res.meta);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  useEffect(() => {
    if (id) { get_term(id).then(setSelected).catch(e => setToast((e as Error).message)); }
    else { setSelected(null); }
  }, [id]);
  const handleCreate = async () => {
    setSaving(true);
    try { await create_term(form); setModal(null); setFilters({ ...filters }); setToast('Term created'); }
    catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const data: TermUpdateRequest = { name: form.name, start_date: form.start_date, end_date: form.end_date, academic_year: form.academic_year, description: form.description };
      await update_term(selected.id, data);
      setModal(null); setFilters({ ...filters }); setToast('Term updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (item: TermResponse) => {
    if (!window.confirm(`Delete ${item.name}?`)) return;
    try { await delete_term(item.id); setFilters({ ...filters }); setToast('Term deleted'); }
    catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: TermResponse) => {
    setSelected(item);
    setForm({ name: item.name, start_date: item.start_date, end_date: item.end_date, academic_year: item.academic_year, description: item.description });
    setModal('edit');
  };
  const columns = [
    { key: 'name' as keyof TermResponse, header: 'Name' },
    { key: 'academic_year' as keyof TermResponse, header: 'Academic Year' },
    { key: 'start_date' as keyof TermResponse, header: 'Start' },
    { key: 'end_date' as keyof TermResponse, header: 'End' },
    { key: 'course_count' as keyof TermResponse, header: 'Courses' },
    { key: 'status' as keyof TermResponse, header: 'Status', render: (v: unknown) => <span className={`badge ${v === 'active' ? 'badge-success' : v === 'upcoming' ? 'badge-info' : 'badge-neutral'}`}>{String(v)}</span> },
    { key: 'id' as keyof TermResponse, header: 'Actions', render: (_: unknown, row: TermResponse) => (
      <div className="action-buttons">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/terms/${row.id}`); }}>View</button>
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
            <p className="page-subtitle">{selected.academic_year}</p>
          </div>
          <div className="topbar-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/terms')}>Back</button>
            <button className="btn btn-primary" onClick={() => openEdit(selected)}>Edit</button>
          </div>
        </div>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`badge ${selected.status === 'active' ? 'badge-success' : 'badge-neutral'}`}>{selected.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Start Date</div><div className="detail-value">{selected.start_date}</div></div>
            <div className="detail-item"><div className="detail-label">End Date</div><div className="detail-value">{selected.end_date}</div></div>
            <div className="detail-item"><div className="detail-label">Courses</div><div className="detail-value">{selected.course_count}</div></div>
            <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{selected.description || '-'}</div></div>
          </div>
        </div>
        {toast && <div className="toast">{toast}<button className="toast-close" onClick={() => setToast(null)}>×</button></div>}
      </>
    );
  }
  return (
    <>
      <div className="topbar">
        <div>
          <h1 className="page-title">Academic Terms</h1>
          <p className="page-subtitle">Manage semesters and academic periods</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ name: '', start_date: '', end_date: '', academic_year: '' }); setModal('create'); }}>+ Add Term</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as TermListParams['status'] || undefined, page: 1 })}>
            <option value="">All</option>
            {TERM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : <DataTable data={items} columns={columns} emptyMessage="No terms found" />}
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
              <h2 className="modal-title">{modal === 'create' ? 'Add Term' : 'Edit Term'}</h2>
              <button className="modal-close" onClick={() => setModal(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Academic Year</label>
              <input className="form-input" value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} placeholder="2024-2025" />
            </div>
            <div className="form-group">
              <label className="form-label required">Start Date</label>
              <input className="form-input" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">End Date</label>
              <input className="form-input" type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" rows={3} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={modal === 'create' ? handleCreate : handleUpdate}>
                {saving ? 'Saving...' : modal === 'create' ? 'Create' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}<button className="toast-close" onClick={() => setToast(null)}>×</button></div>}
    </>
  );
}