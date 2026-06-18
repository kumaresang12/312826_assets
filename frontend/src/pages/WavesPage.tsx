import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPill(status: WaveStatus) {
  const colors: Record<WaveStatus, string> = { planned: 'pill-gray', active: 'pill-blue', completed: 'pill-green', cancelled: 'pill-red' };
  return <span className={`pill ${colors[status]}`}>{status}</span>;
}
export default function WavesPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({
    search: '',
    status: (searchParams.get('status') as WaveStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate & WaveUpdate>({ name: '', start_date: '', end_date: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const loadData = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const res = await list_waves(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', start_date: '', end_date: '' });
    setShowModal(true);
  };
  const openEdit = (item: WaveResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      start_date: item.start_date,
      end_date: item.end_date,
      status: item.status,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_wave(editItem.id, form);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Wave updated');
      } else {
        const created = await create_wave(form as WaveCreate);
        setItems((prev) => [created, ...prev]);
        setToast('Wave created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: WaveResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_wave(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Wave deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as WaveStatus) },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'application_count', header: 'Applications' },
    { key: 'completed_count', header: 'Completed' },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Wave</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value as WaveStatus) || undefined, page: 1 })}>
          <option value="">All Status</option>
          {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={items}
            columns={columns}
            actions={(row) => (
              <div className="actions">
                <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="action-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )}
          />
        )}
      </div>
      <div className="pagination">
        <div className="pagination-info">Showing {items.length} of {total} waves</div>
        <div className="pagination-controls">
          <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
          <button className="btn btn-sm btn-secondary" disabled={items.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Wave' : 'Add Wave'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label required">Start Date</label><input type="date" className="form-input" value={form.start_date || ''} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">End Date</label><input type="date" className="form-input" value={form.end_date || ''} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
              {editItem && <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as WaveStatus })}>{WAVE_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}</select></div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}