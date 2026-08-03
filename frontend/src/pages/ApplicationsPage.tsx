import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application, list_waves } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, WaveResponse } from '../types';
import { APPLICATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: '',
    status: (searchParams.get('status') as ApplicationListParams['status']) || undefined,
    priority: undefined,
    wave_id: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({ name: '', description: '', priority: 'medium' });
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadWaves = async () => {
      try {
        const res = await list_waves({ page_size: 100 });
        setWaves(res.items);
      } catch (e) { console.error(e); }
    };
    loadWaves();
  }, []);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => { setFilters(f => ({ ...f, search: value, page: 1 })); }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    try {
      await create_application(form);
      setShowModal(false);
      setForm({ name: '', description: '', priority: 'medium' });
      setToast('Application created successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_application(editItem.id, editForm);
      setEditItem(null);
      setToast('Application updated successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_application(id);
      setToast('Application deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      priority: item.priority,
      status: item.status,
      wave_id: item.wave_id,
      owner: item.owner,
      repository_url: item.repository_url,
      estimated_effort_days: item.estimated_effort_days,
      completion_percentage: item.completion_percentage
    });
  };
  const getPriorityPill = (p: string) => {
    const colors: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${colors[p] || 'pill-gray'}`}>{p}</span>;
  };
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-purple', completed: 'pill-green', on_hold: 'pill-yellow' };
    return <span className={`pill ${colors[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'priority', header: 'Priority', render: (v) => getPriorityPill(String(v)) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'wave_name', header: 'Wave', render: (v) => v || '-' },
    { key: 'owner', header: 'Owner', render: (v) => v || '-' },
    { key: 'completion_percentage', header: 'Progress', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'defect_count', header: 'Defects' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Application</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search applications..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as ApplicationListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters(f => ({ ...f, priority: e.target.value as ApplicationListParams['priority'] || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.wave_id || ''} onChange={(e) => setFilters(f => ({ ...f, wave_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Waves</option>
          {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>
      {error && <div className="empty-state"><p>{error}</p></div>}
      {loading ? <div className="loading"><div className="spinner" /></div> : (
        <div className="card">
          <DataTable data={items} columns={columns} keyField="id" actions={(row) => (
            <>
              <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )} />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="page-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = Math.max(1, page - 2) + i;
                if (p > totalPages) return null;
                return <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: p }))}>{p}</button>;
              })}
              <button className="page-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          )}
          <p style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)' }}>Showing {items.length} of {total} applications</p>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Application</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description *</label><textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Priority *</label><select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as ApplicationCreate['priority'] })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={form.wave_id || ''} onChange={(e) => setForm({ ...form, wave_id: e.target.value || null })}><option value="">None</option>{waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Owner</label><input className="form-input" value={form.owner || ''} onChange={(e) => setForm({ ...form, owner: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Repository URL</label><input className="form-input" value={form.repository_url || ''} onChange={(e) => setForm({ ...form, repository_url: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Estimated Effort (days)</label><input type="number" className="form-input" value={form.estimated_effort_days || ''} onChange={(e) => setForm({ ...form, estimated_effort_days: e.target.value ? Number(e.target.value) : null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Application</h2><button className="btn-icon" onClick={() => setEditItem(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description *</label><textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Priority *</label><select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as ApplicationUpdate['priority'] })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status *</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ApplicationUpdate['status'] })}>{APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={editForm.wave_id || ''} onChange={(e) => setEditForm({ ...editForm, wave_id: e.target.value || null })}><option value="">None</option>{waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Owner</label><input className="form-input" value={editForm.owner || ''} onChange={(e) => setEditForm({ ...editForm, owner: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Repository URL</label><input className="form-input" value={editForm.repository_url || ''} onChange={(e) => setEditForm({ ...editForm, repository_url: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Estimated Effort (days)</label><input type="number" className="form-input" value={editForm.estimated_effort_days || ''} onChange={(e) => setEditForm({ ...editForm, estimated_effort_days: e.target.value ? Number(e.target.value) : null })} /></div>
              <div className="form-group"><label className="form-label">Completion % *</label><input type="number" min="0" max="100" className="form-input" value={editForm.completion_percentage ?? ''} onChange={(e) => setEditForm({ ...editForm, completion_percentage: Number(e.target.value) })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}