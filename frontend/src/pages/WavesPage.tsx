import { useState, useEffect } from 'react';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<WaveListParams>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({ name: '', wave_number: 1, status: 'planned' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const res = await list_waves(params);
      setWaves(res.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditingWave(null);
    setForm({ name: '', wave_number: waves.length + 1, status: 'planned' });
    setModalOpen(true);
  };
  const openEdit = (wave: WaveResponse) => {
    setEditingWave(wave);
    setForm({ name: wave.name, wave_number: wave.wave_number, description: wave.description || '', start_date: wave.start_date || '', end_date: wave.end_date || '', status: wave.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingWave) {
        const updateData: WaveUpdate = { name: form.name, description: form.description, start_date: form.start_date, end_date: form.end_date, status: form.status };
        await update_wave(editingWave.id, updateData);
        showToast('Wave updated', 'success');
      } else {
        await create_wave(form);
        showToast('Wave created', 'success');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this wave?')) return;
    try {
      await delete_wave(id);
      showToast('Wave deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: WaveStatus) => {
    const colors: Record<WaveStatus, string> = { planned: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', on_hold: 'pill-orange' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'wave_number', header: 'Wave #' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as WaveStatus) },
    { key: 'start_date', header: 'Start Date', render: (v) => v || '-' },
    { key: 'end_date', header: 'End Date', render: (v) => v || '-' },
    { key: 'application_count', header: 'Applications' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-icon" onClick={() => loadData(filters)} title="Refresh">🔄</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Wave</button>
        </div>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as WaveStatus) || undefined }))}>
            <option value="">All Statuses</option>
            {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : waves.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🌊</div>
            <div className="empty-state-title">No waves found</div>
            <p>Get started by adding your first migration wave.</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={openCreate}>+ Add Wave</button>
          </div>
        ) : (
          <DataTable data={waves} columns={columns} actions={(row) => (
            <>
              <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )} />
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave Number <span className="required">*</span></label>
                <input className="form-input" type="number" min="1" max="10" value={form.wave_number} onChange={(e) => setForm({ ...form, wave_number: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })}></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input className="form-input" type="date" value={form.start_date || ''} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input className="form-input" type="date" value={form.end_date || ''} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'planned'} onChange={(e) => setForm({ ...form, status: e.target.value as WaveStatus })}>
                  {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}