import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration_wave, update_migration_wave } from '../api-client';
import type { MigrationWaveResponse, MigrationWaveUpdate, WaveStatus, RiskLevel } from '../types';
import { WAVE_STATUS_OPTIONS, RISK_LEVEL_OPTIONS } from '../types';
const statusPillClass = (s: WaveStatus) => {
  switch (s) {
    case 'planned': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'on_hold': return 'pill pill-orange';
  }
};
const riskPillClass = (r: RiskLevel) => {
  switch (r) {
    case 'low': return 'pill pill-green';
    case 'medium': return 'pill pill-yellow';
    case 'high': return 'pill pill-orange';
    case 'critical': return 'pill pill-red';
  }
};
export default function MigrationWaveDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wave, setWave] = useState<MigrationWaveResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState<MigrationWaveUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_migration_wave(id);
        setWave(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!wave) return;
    setFormData({
      name: wave.name,
      description: wave.description || '',
      start_date: wave.start_date,
      target_end_date: wave.target_end_date,
      actual_end_date: wave.actual_end_date || undefined,
      status: wave.status,
      risk_level: wave.risk_level
    });
    setModalOpen(true);
  };
  const closeModal = () => setModalOpen(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_migration_wave(id, formData);
      setWave(updated);
      showToast('Wave updated', 'success');
      closeModal();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!wave) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{wave.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={statusPillClass(wave.status)}>{wave.status.replace('_', ' ')}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Risk Level</div>
              <div className="detail-value"><span className={riskPillClass(wave.risk_level)}>{wave.risk_level}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Start Date</div>
              <div className="detail-value">{wave.start_date}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target End Date</div>
              <div className="detail-value">{wave.target_end_date}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Actual End Date</div>
              <div className="detail-value">{wave.actual_end_date || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Components</div>
              <div className="detail-value">{wave.component_count}</div>
            </div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{wave.description || 'No description provided.'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(wave.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(wave.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Migration Wave</h2>
              <button className="modal-close" onClick={closeModal}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={formData.name || ''} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input type="date" className="form-input" value={formData.start_date || ''} onChange={e => setFormData(f => ({ ...f, start_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target End Date</label>
                  <input type="date" className="form-input" value={formData.target_end_date || ''} onChange={e => setFormData(f => ({ ...f, target_end_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual End Date</label>
                  <input type="date" className="form-input" value={formData.actual_end_date || ''} onChange={e => setFormData(f => ({ ...f, actual_end_date: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={formData.status || ''} onChange={e => setFormData(f => ({ ...f, status: e.target.value as WaveStatus }))}>
                    {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Risk Level</label>
                  <select className="form-select" value={formData.risk_level || ''} onChange={e => setFormData(f => ({ ...f, risk_level: e.target.value as RiskLevel }))}>
                    {RISK_LEVEL_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}