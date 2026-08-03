import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_wave, update_wave, list_applications } from '../api-client';
import type { WaveResponse, WaveUpdate, ApplicationResponse, WaveStatus, WaveComplexity } from '../types';
import { WAVE_STATUS_OPTIONS, WAVE_COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WaveDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wave, setWave] = useState<WaveResponse | null>(null);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<WaveUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (id) loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const [waveData, appsData] = await Promise.all([
        get_wave(id!),
        list_applications({ wave_id: id, page_size: 100 })
      ]);
      setWave(waveData);
      setApps(appsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openEditModal = () => {
    if (!wave) return;
    setEditForm({
      name: wave.name, description: wave.description, complexity: wave.complexity,
      duration_months: wave.duration_months, start_date: wave.start_date,
      status: wave.status, progress_percent: wave.progress_percent
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!wave) return;
    setSubmitting(true);
    try {
      const updated = await update_wave(wave.id, editForm);
      setWave(updated);
      setShowEditModal(false);
      setToast('Wave updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const getStatusPill = (status: WaveStatus) => {
    const colors: Record<WaveStatus, string> = {
      not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red'
    };
    return colors[status];
  };
  const getComplexityPill = (complexity: WaveComplexity) => {
    const colors: Record<WaveComplexity, string> = {
      low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red'
    };
    return colors[complexity];
  };
  const getProgressClass = (percent: number) => {
    if (percent < 33) return 'low';
    if (percent < 66) return 'medium';
    return 'high';
  };
  const appColumns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className="pill pill-blue">{(v as string).replace('_', ' ')}</span> },
    { key: 'test_coverage', header: 'Coverage', render: (v) => `${(v as number)?.toFixed(1) || 0}%` },
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v) => v || '-' },
    { key: 'rollout_percent', header: 'Rollout', render: (v) => `${v}%` }
  ];
  if (loading) return <div className="loading">Loading wave details...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!wave) return <div className="empty-state"><p>Wave not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{wave.name}</h1>
          <div className="detail-meta">
            <span className={`pill ${getStatusPill(wave.status)}`}>{wave.status.replace('_', ' ')}</span>
            <span className={`pill ${getComplexityPill(wave.complexity)}`}>{wave.complexity}</span>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit Wave</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-item-label">Description</div>
          <div className="detail-item-value">{wave.description || '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Duration</div>
          <div className="detail-item-value">{wave.duration_months} months</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Start Date</div>
          <div className="detail-item-value">{wave.start_date ? new Date(wave.start_date).toLocaleDateString() : '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Progress</div>
          <div className="detail-item-value">
            <div className="progress-bar" style={{ marginBottom: 4 }}>
              <div className={`progress-fill ${getProgressClass(wave.progress_percent)}`} style={{ width: `${wave.progress_percent}%` }}></div>
            </div>
            {wave.progress_percent}%
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Applications</div>
          <div className="detail-item-value">{wave.application_count}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Created</div>
          <div className="detail-item-value">{new Date(wave.created_at).toLocaleDateString()}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Applications in this Wave</div>
        <div className="card-body">
          {apps.length === 0 ? (
            <div className="empty-state"><p>No applications in this wave</p></div>
          ) : (
            <DataTable data={apps} columns={appColumns} onRowClick={(row) => navigate(`/applications/${row.id}`)} />
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Wave</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editForm.complexity || ''} onChange={e => setEditForm({ ...editForm, complexity: e.target.value as WaveComplexity })}>
                  {WAVE_COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Duration (months)</label>
                <input type="number" className="form-input" min={1} max={12} value={editForm.duration_months || ''} onChange={e => setEditForm({ ...editForm, duration_months: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={editForm.start_date || ''} onChange={e => setEditForm({ ...editForm, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as WaveStatus })}>
                  {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.progress_percent ?? ''} onChange={e => setEditForm({ ...editForm, progress_percent: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}