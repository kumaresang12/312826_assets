import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function WavesPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({
    search: '',
    status: (searchParams.get('status') as WaveListParams['status']) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({ name: '', start_date: '', end_date: '' });
  const [editForm, setEditForm] = useState<WaveUpdate>({});
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const res = await list_waves(params);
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
      await create_wave(form);
      setShowModal(false);
      setForm({ name: '', start_date: '', end_date: '' });
      setToast('Wave created successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_wave(editItem.id, editForm);
      setEditItem(null);
      setToast('Wave updated successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wave?')) return;
    try {
      await delete_wave(id);
      setToast('Wave deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: WaveResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      start_date: item.start_date,
      end_date: item.end_date,
      status: item.status
    });
  };
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { planned: 'pill-gray', active: 'pill-blue', completed: 'pill-green', cancelled: 'pill-red' };
    return <span className={`pill ${colors[s] || 'pill-gray'}`}>{s}</span>;
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'start_date', header: 'Start Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'end_date', header: 'End Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'application_count', header: 'Applications' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Wave</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search waves..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as WaveListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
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
          <p style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)' }}>Showing {items.length} of {total} waves</p>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Wave</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Start Date *</label><input type="date" className="form-input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">End Date *</label><input type="date" className="form-input" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Wave</h2><button className="btn-icon" onClick={() => setEditItem(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Start Date *</label><input type="date" className="form-input" value={editForm.start_date || ''} onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">End Date *</label><input type="date" className="form-input" value={editForm.end_date || ''} onChange={(e) => setEditForm({ ...editForm, end_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Status *</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as WaveUpdate['status'] })}>{WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}