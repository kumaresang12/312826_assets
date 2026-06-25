import { useState, useEffect } from 'react';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
export default function WavesPage() {
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [form, setForm] = useState<WaveCreate>({
    wave_number: 1,
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    target_traffic_percentage: 0,
    status: 'planned',
  });
  const [saving, setSaving] = useState(false);
  const loadWaves = async (status?: string) => {
    try {
      setLoading(true);
      const params = status ? { status: status as WaveStatus } : {};
      const data = await list_waves(params);
      setWaves(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadWaves(statusFilter);
  }, [statusFilter]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setEditingWave(null);
    setForm({
      wave_number: waves.length + 1,
      name: '',
      description: '',
      start_date: '',
      end_date: '',
      target_traffic_percentage: 0,
      status: 'planned',
    });
    setModalOpen(true);
  };
  const openEditModal = (wave: WaveResponse) => {
    setEditingWave(wave);
    setForm({
      wave_number: wave.wave_number,
      name: wave.name,
      description: wave.description || '',
      start_date: wave.start_date,
      end_date: wave.end_date,
      target_traffic_percentage: wave.target_traffic_percentage,
      status: wave.status,
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingWave) {
        const updateData: WaveUpdate = {
          name: form.name,
          description: form.description,
          start_date: form.start_date,
          end_date: form.end_date,
          target_traffic_percentage: form.target_traffic_percentage,
          status: form.status,
        };
        const updated = await update_wave(editingWave.id, updateData);
        setWaves(waves.map((w) => (w.id === updated.id ? updated : w)));
        setToast('Wave updated successfully');
      } else {
        const created = await create_wave(form);
        setWaves([...waves, created]);
        setToast('Wave created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (wave: WaveResponse) => {
    if (!window.confirm(`Delete wave "${wave.name}"?`)) return;
    try {
      await delete_wave(wave.id);
      setWaves(waves.filter((w) => w.id !== wave.id));
      setToast('Wave deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading && waves.length === 0) return <div className="loading"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Wave</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {WAVE_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      {error && <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>}
      {!error && waves.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">🌊</div>
          <div className="empty-state-text">No waves found</div>
          <button className="btn btn-primary" onClick={openCreateModal}>Create First Wave</button>
        </div>
      )}
      <div className="wave-grid">
        {waves.map((wave) => (
          <div key={wave.id} className="wave-card">
            <div className="wave-card-header">
              <div>
                <div className="wave-number">Wave {wave.wave_number}</div>
                <div className="wave-name">{wave.name}</div>
                <span className={`pill pill-${wave.status}`}>{wave.status.replace('_', ' ')}</span>
              </div>
              <div className="wave-card-actions">
                <button className="btn-icon" onClick={() => openEditModal(wave)} title="Edit">✏️</button>
                <button className="btn-icon delete" onClick={() => handleDelete(wave)} title="Delete">🗑️</button>
              </div>
            </div>
            <div className="wave-meta">
              <span>📅 {wave.start_date} - {wave.end_date}</span>
              <span>🎯 {wave.target_traffic_percentage}% Traffic</span>
              <span>⚡ {wave.feature_count} Features</span>
            </div>
            <div className="wave-progress">
              <div className="wave-progress-label">
                <span>Progress</span>
                <span>{wave.progress_percentage}%</span>
              </div>
              <div className="progress-bar">
                <div className={`progress-fill ${wave.progress_percentage === 100 ? 'complete' : ''}`} style={{ width: `${wave.progress_percentage}%` }}></div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingWave ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Wave Number</label>
                  <input type="number" className="form-input" value={form.wave_number} onChange={(e) => setForm({ ...form, wave_number: Number(e.target.value) })} min={1} max={10} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={100} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={1000} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input type="date" className="form-input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">End Date</label>
                  <input type="date" className="form-input" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Target Traffic %</label>
                  <input type="number" className="form-input" value={form.target_traffic_percentage} onChange={(e) => setForm({ ...form, target_traffic_percentage: Number(e.target.value) })} min={0} max={100} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as WaveStatus })}>
                    {WAVE_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : (editingWave ? 'Update' : 'Create')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}