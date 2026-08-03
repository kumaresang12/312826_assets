import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave } from '../api-client';
import type { WaveResponse, WaveCreate, WaveUpdate, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';

export default function WavesPage() {
  const navigate = useNavigate();
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingWave, setEditingWave] = useState<WaveResponse | null>(null);
  const [createForm, setCreateForm] = useState<WaveCreate>({ name: '', wave_number: 1, description: '', start_date: '', end_date: '', target_coverage: 80 });
  const [editForm, setEditForm] = useState<WaveUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const loadData = async () => {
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
    loadData();
  }, [statusFilter]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_wave(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', wave_number: 1, description: '', start_date: '', end_date: '', target_coverage: 80 });
      setToast('Wave created successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWave) return;
    setSubmitting(true);
    try {
      await update_wave(editingWave.id, editForm);
      setEditingWave(null);
      setToast('Wave updated successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (wave: WaveResponse) => {
    if (!window.confirm(`Delete wave "${wave.name}"?`)) return;
    try {
      await delete_wave(wave.id);
      setToast('Wave deleted');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (wave: WaveResponse, newStatus: WaveStatus) => {
    try {
      await update_wave(wave.id, { status: newStatus });
      setStatusDropdown(null);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (wave: WaveResponse) => {
    setEditingWave(wave);
    setEditForm({ name: wave.name, description: wave.description, start_date: wave.start_date, end_date: wave.end_date, status: wave.status, progress_percentage: wave.progress_percentage, target_coverage: wave.target_coverage });
  };

  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'planned': return 'pill pill-gray';
      case 'in_progress': return 'pill pill-blue';
      case 'completed': return 'pill pill-green';
      case 'blocked': return 'pill pill-red';
      default: return 'pill pill-gray';
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Wave</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <div style={{ padding: '2rem', color: 'var(--color-danger)' }}>Error: {error}</div>
        ) : waves.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🌊</div>
            <p>No waves found. Click +Add Wave to create one.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Progress</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Defects</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {waves.map((wave) => (
                  <tr key={wave.id}>
                    <td onClick={() => navigate(`/waves/${wave.id}`)} style={{ cursor: 'pointer' }}>{wave.wave_number}</td>
                    <td onClick={() => navigate(`/waves/${wave.id}`)} style={{ cursor: 'pointer' }}>{wave.name}</td>
                    <td style={{ position: 'relative' }}>
                      <span className={`${getStatusPillClass(wave.status)} pill-clickable`} onClick={() => setStatusDropdown(statusDropdown === wave.id ? null : wave.id)}>
                        {wave.status.replace('_', ' ')}
                      </span>
                      {statusDropdown === wave.id && (
                        <div className="inline-dropdown">
                          {WAVE_STATUS_OPTIONS.map((s) => (
                            <div key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(wave, s)}>{s.replace('_', ' ')}</div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar" style={{ width: '80px' }}>
                          <div className="progress-fill" style={{ width: `${wave.progress_percentage}%` }}></div>
                        </div>
                        <span style={{ fontSize: '0.75rem' }}>{wave.progress_percentage}%</span>
                      </div>
                    </td>
                    <td>{wave.start_date}</td>
                    <td>{wave.end_date}</td>
                    <td>{wave.defect_count}</td>
                    <td className="actions" onClick={(e) => e.stopPropagation()}>
                      <button className="btn btn-icon" onClick={() => openEditModal(wave)}>✏️</button>
                      <button className="btn btn-icon" onClick={() => handleDelete(wave)}>🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Wave</h2>
              <button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" required value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Wave Number *</label>
                  <input className="form-input" type="number" min="1" max="10" required value={createForm.wave_number} onChange={(e) => setCreateForm({ ...createForm, wave_number: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea className="form-textarea" required value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input className="form-input" type="date" required value={createForm.start_date} onChange={(e) => setCreateForm({ ...createForm, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input className="form-input" type="date" required value={createForm.end_date} onChange={(e) => setCreateForm({ ...createForm, end_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Coverage (%)</label>
                  <input className="form-input" type="number" min="0" max="100" value={createForm.target_coverage ?? 80} onChange={(e) => setCreateForm({ ...createForm, target_coverage: Number(e.target.value) })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editingWave && (
        <div className="modal-overlay" onClick={() => setEditingWave(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Wave</h2>
              <button className="btn btn-icon" onClick={() => setEditingWave(null)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" required value={editForm.name ?? ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea className="form-textarea" required value={editForm.description ?? ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input className="form-input" type="date" required value={editForm.start_date ?? ''} onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input className="form-input" type="date" required value={editForm.end_date ?? ''} onChange={(e) => setEditForm({ ...editForm, end_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status ?? ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as WaveStatus })}>
                    {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Progress (%)</label>
                  <input className="form-input" type="number" min="0" max="100" value={editForm.progress_percentage ?? 0} onChange={(e) => setEditForm({ ...editForm, progress_percentage: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Coverage (%)</label>
                  <input className="form-input" type="number" min="0" max="100" value={editForm.target_coverage ?? 80} onChange={(e) => setEditForm({ ...editForm, target_coverage: Number(e.target.value) })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingWave(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}