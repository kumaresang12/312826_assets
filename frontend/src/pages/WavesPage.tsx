import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';

function getStatusPill(status: string): string {
  const map: Record<string, string> = { planned: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', paused: 'pill-yellow' };
  return map[status] || 'pill-gray';
}

export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({ status: '' });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({ name: '', description: '', start_date: '', end_date: '', priority: 5 });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const navigate = useNavigate();

  const loadData = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const res = await list_waves({ ...params, page, page_size: 20 });
      setWaves(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  const handleCreate = async () => {
    try {
      await create_wave(form);
      setShowModal(false);
      setForm({ name: '', description: '', start_date: '', end_date: '', priority: 5 });
      loadData(filters);
      setToast('Wave created');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    const update: WaveUpdate = { name: form.name, description: form.description, start_date: form.start_date, end_date: form.end_date, priority: form.priority };
    try {
      await update_wave(editItem.id, update);
      setEditItem(null);
      setShowModal(false);
      loadData(filters);
      setToast('Wave updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (wave: WaveResponse) => {
    if (!window.confirm(`Delete wave "${wave.name}"?`)) return;
    try { await delete_wave(wave.id); loadData(filters); setToast('Wave deleted'); }
    catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (wave: WaveResponse) => {
    setEditItem(wave);
    setForm({ name: wave.name, description: wave.description || '', start_date: wave.start_date, end_date: wave.end_date, priority: wave.priority });
    setShowModal(true);
  };

  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as string)}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'application_count', header: 'Apps' },
    { key: 'total_data_size_gb', header: 'Data (GB)', render: v => (v as number).toFixed(2) },
    { key: 'progress_percent', header: 'Progress', render: v => (
      <div style={{ minWidth: '100px' }}>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <div className="progress-text">{v}%</div>
      </div>
    )},
    { key: 'id' as keyof WaveResponse, header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', description: '', start_date: '', end_date: '', priority: 5 }); setShowModal(true); }}>+ Add Wave</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as WaveListParams['status'] })); setPage(1); }}>
              <option value="">All Statuses</option>
              {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
        {loading ? <div className="loading">Loading...</div> : <DataTable data={waves} columns={columns} keyField="id" onRowClick={row => navigate(`/waves/${row.id}`)} />}
        <div className="pagination">
          <span className="pagination-info">Showing {waves.length} of {total}</span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit' : 'Create'} Wave</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Start Date</label><input className="form-input" type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">End Date</label><input className="form-input" type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Priority (1-10)</label><input className="form-input" type="number" min="1" max="10" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}