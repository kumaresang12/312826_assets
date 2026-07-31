import { useState, useEffect } from 'react';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showModal, setShowModal] = useState(false);
  const [editWave, setEditWave] = useState<WaveResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<WaveCreate>({
    name: '',
    wave_number: 1,
    description: '',
    target_component_count: 1,
    estimated_hours_min: 1,
    estimated_hours_max: 10,
    start_date: '',
    target_end_date: '',
  });
  const [editForm, setEditForm] = useState<WaveUpdate>({});
  const loadWaves = async () => {
    setLoading(true);
    try {
      const data = await list_waves(statusFilter ? { status: statusFilter as WaveStatus } : {});
      setWaves(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadWaves();
  }, [statusFilter]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleCreate = async () => {
    try {
      const created = await create_wave({
        ...form,
        start_date: form.start_date || undefined,
        target_end_date: form.target_end_date || undefined,
      });
      setWaves([...waves, created]);
      setShowModal(false);
      setForm({ name: '', wave_number: 1, description: '', target_component_count: 1, estimated_hours_min: 1, estimated_hours_max: 10, start_date: '', target_end_date: '' });
      setToast('Wave created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editWave) return;
    try {
      const updated = await update_wave(editWave.id, editForm);
      setWaves(waves.map((w) => (w.id === updated.id ? updated : w)));
      setEditWave(null);
      setToast('Wave updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wave?')) return;
    try {
      await delete_wave(id);
      setWaves(waves.filter((w) => w.id !== id));
      setToast('Wave deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (wave: WaveResponse) => {
    setEditWave(wave);
    setEditForm({
      name: wave.name,
      description: wave.description || '',
      status: wave.status,
      target_component_count: wave.target_component_count,
      estimated_hours_min: wave.estimated_hours_min,
      estimated_hours_max: wave.estimated_hours_max,
      start_date: wave.start_date || '',
      target_end_date: wave.target_end_date || '',
      actual_end_date: wave.actual_end_date || '',
    });
  };
  const getStatusPillClass = (status: WaveStatus) => {
    switch (status) {
      case 'not_started': return 'pill-gray';
      case 'in_progress': return 'pill-blue';
      case 'completed': return 'pill-green';
      case 'blocked': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'wave_number', header: '#' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(v as WaveStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'target_component_count', header: 'Target' },
    { key: 'migrated_component_count', header: 'Migrated' },
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${Number(v)}%` }} /></div>
        <span>{Number(v).toFixed(1)}%</span>
      </div>
    )},
    { key: 'start_date', header: 'Start Date', render: (v) => v ? String(v) : '-' },
    { key: 'target_end_date', header: 'Target End', render: (v) => v ? String(v) : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Waves</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Wave</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading waves...</div>
      ) : waves.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-title">No waves found</div>
            <div className="empty-state-text">Create your first migration wave to get started.</div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Wave</button>
          </div>
        </div>
      ) : (
        <div className="card">
          <DataTable data={waves} columns={columns} actions={(row) => (
            <>
              <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn-icon delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )} />
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Wave</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave Number</label>
                <input type="number" min="1" max="10" className="form-input" value={form.wave_number} onChange={(e) => setForm({ ...form, wave_number: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Component Count</label>
                <input type="number" min="1" className="form-input" value={form.target_component_count} onChange={(e) => setForm({ ...form, target_component_count: Number(e.target.value) })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Est. Hours Min</label>
                  <input type="number" min="1" className="form-input" value={form.estimated_hours_min} onChange={(e) => setForm({ ...form, estimated_hours_min: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Est. Hours Max</label>
                  <input type="number" min="1" className="form-input" value={form.estimated_hours_max} onChange={(e) => setForm({ ...form, estimated_hours_max: Number(e.target.value) })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input type="date" className="form-input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target End Date</label>
                  <input type="date" className="form-input" value={form.target_end_date} onChange={(e) => setForm({ ...form, target_end_date: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editWave && (
        <div className="modal-overlay" onClick={() => setEditWave(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Wave</h2>
              <button className="modal-close" onClick={() => setEditWave(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as WaveStatus })}>
                  {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Target Component Count</label>
                <input type="number" min="1" className="form-input" value={editForm.target_component_count || 0} onChange={(e) => setEditForm({ ...editForm, target_component_count: Number(e.target.value) })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Est. Hours Min</label>
                  <input type="number" min="1" className="form-input" value={editForm.estimated_hours_min || 0} onChange={(e) => setEditForm({ ...editForm, estimated_hours_min: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Est. Hours Max</label>
                  <input type="number" min="1" className="form-input" value={editForm.estimated_hours_max || 0} onChange={(e) => setEditForm({ ...editForm, estimated_hours_max: Number(e.target.value) })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input type="date" className="form-input" value={editForm.start_date || ''} onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target End Date</label>
                  <input type="date" className="form-input" value={editForm.target_end_date || ''} onChange={(e) => setEditForm({ ...editForm, target_end_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual End Date</label>
                  <input type="date" className="form-input" value={editForm.actual_end_date || ''} onChange={(e) => setEditForm({ ...editForm, actual_end_date: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditWave(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}