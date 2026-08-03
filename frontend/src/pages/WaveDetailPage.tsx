import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_wave, update_wave, list_defects, create_defect } from '../api-client';
import type { WaveResponse, WaveUpdate, DefectResponse, DefectCreate, WaveStatus, DefectSeverity } from '../types';
import { WAVE_STATUS_OPTIONS, DEFECT_SEVERITY_OPTIONS } from '../types';

export default function WaveDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wave, setWave] = useState<WaveResponse | null>(null);
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDefectModal, setShowDefectModal] = useState(false);
  const [editForm, setEditForm] = useState<WaveUpdate>({});
  const [defectForm, setDefectForm] = useState<DefectCreate>({ title: '', severity: 'P2', wave_id: id ?? '' });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [waveData, defectsData] = await Promise.all([get_wave(id), list_defects({ wave_id: id })]);
      setWave(waveData);
      setDefects(defectsData.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEditModal = () => {
    if (!wave) return;
    setEditForm({ name: wave.name, description: wave.description, start_date: wave.start_date, end_date: wave.end_date, status: wave.status, progress_percentage: wave.progress_percentage, target_coverage: wave.target_coverage });
    setShowEditModal(true);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      await update_wave(id, editForm);
      setShowEditModal(false);
      setToast('Wave updated');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateDefect = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_defect({ ...defectForm, wave_id: id ?? '' });
      setShowDefectModal(false);
      setDefectForm({ title: '', severity: 'P2', wave_id: id ?? '' });
      setToast('Defect created');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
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

  const getSeverityPillClass = (severity: string) => {
    switch (severity) {
      case 'P0': return 'pill pill-red';
      case 'P1': return 'pill pill-orange';
      case 'P2': return 'pill pill-yellow';
      case 'P3': return 'pill pill-gray';
      default: return 'pill pill-gray';
    }
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ padding: '2rem', color: 'var(--color-danger)' }}>Error: {error}</div>;
  if (!wave) return null;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate('/waves')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">Wave #{wave.wave_number}: {wave.name}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={getStatusPillClass(wave.status)}>{wave.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">
              <div className="progress-bar" style={{ width: '100%', marginBottom: '0.25rem' }}>
                <div className="progress-fill" style={{ width: `${wave.progress_percentage}%` }}></div>
              </div>
              <span>{wave.progress_percentage}%</span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Start Date</div>
            <div className="detail-value">{wave.start_date}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">End Date</div>
            <div className="detail-value">{wave.end_date}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Coverage</div>
            <div className="detail-value">{wave.target_coverage}%</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Defect Count</div>
            <div className="detail-value">{wave.defect_count}</div>
          </div>
        </div>
        <div style={{ marginTop: '1rem' }}>
          <div className="detail-label">Description</div>
          <p style={{ marginTop: '0.5rem' }}>{wave.description}</p>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="section-title" style={{ margin: 0 }}>Defects</h2>
        <button className="btn btn-primary" onClick={() => setShowDefectModal(true)}>+ Add Defect</button>
      </div>
      <div className="card">
        {defects.length === 0 ? (
          <div className="empty-state">No defects for this wave.</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Severity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {defects.map((defect) => (
                  <tr key={defect.id} onClick={() => navigate(`/defects/${defect.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{defect.defect_number}</td>
                    <td>{defect.title}</td>
                    <td><span className={getSeverityPillClass(defect.severity)}>{defect.severity}</span></td>
                    <td><span className={getStatusPillClass(defect.status)}>{defect.status.replace('_', ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Wave</h2>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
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
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showDefectModal && (
        <div className="modal-overlay" onClick={() => setShowDefectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Defect</h2>
              <button className="btn btn-icon" onClick={() => setShowDefectModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateDefect}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input className="form-input" required value={defectForm.title} onChange={(e) => setDefectForm({ ...defectForm, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={defectForm.description ?? ''} onChange={(e) => setDefectForm({ ...defectForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Severity *</label>
                  <select className="form-select" required value={defectForm.severity} onChange={(e) => setDefectForm({ ...defectForm, severity: e.target.value as DefectSeverity })}>
                    {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Affected Component</label>
                  <input className="form-input" value={defectForm.affected_component ?? ''} onChange={(e) => setDefectForm({ ...defectForm, affected_component: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input className="form-input" value={defectForm.assigned_to ?? ''} onChange={(e) => setDefectForm({ ...defectForm, assigned_to: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDefectModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}