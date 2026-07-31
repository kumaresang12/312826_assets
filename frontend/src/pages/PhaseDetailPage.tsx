import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_phase, update_phase } from '../api-client';
import type { PhaseResponse, PhaseUpdate } from '../types';
import { PHASE_STATUS_OPTIONS } from '../types';
export default function PhaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<PhaseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<PhaseUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_phase(id);
        setPhase(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!phase) return;
    setEditForm({ name: phase.name, description: phase.description, budget: phase.budget, budget_spent: phase.budget_spent, start_date: phase.start_date, end_date: phase.end_date, status: phase.status, progress_percent: phase.progress_percent, key_deliverables: phase.key_deliverables || '' });
    setShowEdit(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_phase(id, editForm);
      setPhase(updated);
      setShowEdit(false);
      setToast('Phase updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const formatCurrency = (val: number) => `$${val.toLocaleString()}`;
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!phase) return <div className="empty-state"><p>Phase not found.</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Phase: {phase.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Phase Number</div>
              <div className="detail-value">{phase.phase_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(phase.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Progress</div>
              <div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="progress-bar" style={{ width: '100px' }}>
                  <div className="progress-fill" style={{ width: `${phase.progress_percent}%` }} />
                </div>
                <span>{phase.progress_percent}%</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Budget</div>
              <div className="detail-value">{formatCurrency(phase.budget)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Budget Spent</div>
              <div className="detail-value">{formatCurrency(phase.budget_spent)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Start Date</div>
              <div className="detail-value">{formatDate(phase.start_date)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">End Date</div>
              <div className="detail-value">{formatDate(phase.end_date)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDate(phase.created_at)}</div>
            </div>
            <div className="detail-item detail-full">
              <div className="detail-label">Description</div>
              <div className="detail-value">{phase.description}</div>
            </div>
            {phase.key_deliverables && (
              <div className="detail-item detail-full">
                <div className="detail-label">Key Deliverables</div>
                <div className="detail-value">{phase.key_deliverables}</div>
              </div>
            )}
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Phase</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Budget <span className="required">*</span></label>
                  <input type="number" className="form-input" value={editForm.budget || 0} onChange={(e) => setEditForm({ ...editForm, budget: Number(e.target.value) })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Budget Spent</label>
                  <input type="number" className="form-input" value={editForm.budget_spent || 0} onChange={(e) => setEditForm({ ...editForm, budget_spent: Number(e.target.value) })} min={0} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={editForm.start_date || ''} onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={editForm.end_date || ''} onChange={(e) => setEditForm({ ...editForm, end_date: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={editForm.status || 'not_started'} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as PhaseUpdate['status'] })}>
                    {PHASE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Progress % <span className="required">*</span></label>
                  <input type="number" className="form-input" value={editForm.progress_percent || 0} onChange={(e) => setEditForm({ ...editForm, progress_percent: Number(e.target.value) })} min={0} max={100} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Key Deliverables</label>
                <textarea className="form-textarea" value={editForm.key_deliverables || ''} onChange={(e) => setEditForm({ ...editForm, key_deliverables: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}