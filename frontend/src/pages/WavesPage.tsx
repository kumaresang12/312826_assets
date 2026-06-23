import { useState, useEffect } from 'react';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveStatus, WavePhase } from '../types';
import { WAVE_STATUS_OPTIONS, WAVE_PHASE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<WaveStatus, string> = {
  planned: 'pill-gray',
  in_progress: 'pill-blue',
  completed: 'pill-green',
  blocked: 'pill-red'
};
export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({ name: '', phase: 'foundation' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: WaveListParams) => {
    setLoading(true);
    try {
      const data = await list_waves(params);
      setWaves(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setEditingWave(null);
    setForm({ name: '', phase: 'foundation' });
    setModalOpen(true);
  };
  const openEdit = (wave: WaveResponse) => {
    setEditingWave(wave);
    setForm({
      name: wave.name,
      description: wave.description,
      phase: wave.phase,
      status: wave.status,
      start_date: wave.start_date,
      target_end_date: wave.target_end_date
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingWave) {
        const updated = await update_wave(editingWave.id, form as WaveUpdate);
        setWaves(prev => prev.map(w => w.id === updated.id ? updated : w));
        setToast('Wave updated successfully');
      } else {
        const created = await create_wave(form);
        setWaves(prev => [...prev, created]);
        setToast('Wave created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wave?')) return;
    try {
      await delete_wave(id);
      setWaves(prev => prev.filter(w => w.id !== id));
      setToast('Wave deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as WaveStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'start_date', header: 'Start Date', render: (v) => v ? String(v) : '-' },
    { key: 'target_end_date', header: 'Target End', render: (v) => v ? String(v) : '-' },
    { key: 'component_count', header: 'Components' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Wave</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status ?? ''}
            onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as WaveStatus || undefined }))}
          >
            <option value="">All Statuses</option>
            {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading waves...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : (
          <DataTable data={waves} columns={columns} keyExtractor={w => w.id} />
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description ?? ''} onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={form.phase} onChange={e => setForm(prev => ({ ...prev, phase: e.target.value as WavePhase }))}>
                  {WAVE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status ?? 'planned'} onChange={e => setForm(prev => ({ ...prev, status: e.target.value as WaveStatus }))}>
                  {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={form.start_date ?? ''} onChange={e => setForm(prev => ({ ...prev, start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target End Date</label>
                <input type="date" className="form-input" value={form.target_end_date ?? ''} onChange={e => setForm(prev => ({ ...prev, target_end_date: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name}>
                {submitting ? 'Saving...' : (editingWave ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}