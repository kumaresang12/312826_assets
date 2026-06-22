import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<WaveResponse | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({});
  const [form, setForm] = useState<WaveCreate>({ name: '', wave_number: 1, start_date: '', end_date: '' });
  const navigate = useNavigate();
  const loadData = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const res = await list_waves({ ...params, page });
      setWaves(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleCreate = async () => {
    try {
      await create_wave(form);
      setModalOpen(false);
      setForm({ name: '', wave_number: 1, start_date: '', end_date: '' });
      setToast('Wave created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: WaveUpdate = { name: form.name, description: form.description, start_date: form.start_date, end_date: form.end_date, status: form.status };
      await update_wave(editItem.id, updateData);
      setEditItem(null);
      setModalOpen(false);
      setToast('Wave updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this wave?')) return;
    try {
      await delete_wave(id);
      setToast('Wave deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (wave: WaveResponse, status: WaveResponse['status']) => {
    try {
      await update_wave(wave.id, { status });
      setToast('Status updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (wave: WaveResponse) => {
    setEditItem(wave);
    setForm({ name: wave.name, description: wave.description || '', wave_number: wave.wave_number, start_date: wave.start_date, end_date: wave.end_date, status: wave.status });
    setModalOpen(true);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', wave_number: waves.length + 1, start_date: '', end_date: '' });
    setModalOpen(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { planned: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', on_hold: 'pill-yellow' };
    return colors[status] || 'pill-gray';
  };
  const StatusPill = ({ wave }: { wave: WaveResponse }) => {
    const [open, setOpen] = useState(false);
    return (
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <span className={`pill ${getStatusPill(wave.status)}`} onClick={() => setOpen(!open)}>{wave.status.replace('_', ' ')}</span>
        {open && (
          <div className="status-dropdown">
            {WAVE_STATUS_OPTIONS.map(s => (
              <button key={s} onClick={() => { handleStatusChange(wave, s); setOpen(false); }}>{s.replace('_', ' ')}</button>
            ))}
          </div>
        )}
      </div>
    );
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'wave_number', header: 'Wave #' },
    { key: 'name', header: 'Name' },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'application_count', header: 'Applications' },
    { key: 'status', header: 'Status', render: (_, row) => <StatusPill wave={row} /> }
  ];
  if (loading && waves.length === 0) return <div className="loading">Loading waves...</div>;
  return (
    <div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Migration Waves ({total})</h3>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Wave</button>
        </div>
        <div className="filters-bar">
          <select className="filter-input" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as WaveListParams['status'] || undefined })); setPage(1); }}>
            <option value="">All Statuses</option>
            {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        {waves.length === 0 ? (
          <div className="empty-state"><p>No waves found.</p><button className="btn btn-primary" onClick={openCreate}>Create Wave</button></div>
        ) : (
          <>
            <DataTable data={waves} columns={columns} actions={(row) => (
              <div className="actions">
                <button className="action-btn" title="View" onClick={() => navigate(`/waves/${row.id}`)}>👁</button>
                <button className="action-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑</button>
              </div>
            )} />
            <div className="pagination">
              <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>{editItem ? 'Edit Wave' : 'New Wave'}</h3><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Wave Number</label><input type="number" min={1} max={10} className="form-input" value={form.wave_number} onChange={e => setForm(f => ({ ...f, wave_number: Number(e.target.value) }))} disabled={!!editItem} /></div>
              <div className="form-group"><label className="form-label required">Start Date</label><input type="date" className="form-input" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">End Date</label><input type="date" className="form-input" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || 'planned'} onChange={e => setForm(f => ({ ...f, status: e.target.value as WaveCreate['status'] }))}>{WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Save' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}