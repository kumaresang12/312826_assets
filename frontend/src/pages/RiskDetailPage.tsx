import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_risk, update_risk, list_phases } from '../api-client';
import type { RiskResponse, RiskUpdate, PhaseResponse } from '../types';
import { RISK_SEVERITY_OPTIONS, RISK_STATUS_OPTIONS } from '../types';
export default function RiskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [risk, setRisk] = useState<RiskResponse | null>(null);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<RiskUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [data, phaseData] = await Promise.all([get_risk(id), list_phases({})]);
        setRisk(data);
        setPhases(phaseData);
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
    if (!risk) return;
    setEditForm({ title: risk.title, description: risk.description, severity: risk.severity, status: risk.status, phase_id: risk.phase_id || undefined, mitigation_plan: risk.mitigation_plan || '', owner: risk.owner || '' });
    setShowEdit(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_risk(id, editForm);
      setRisk(updated);
      setShowEdit(false);
      setToast('Risk updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const getSeverityPill = (severity: string) => {
    const map: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${map[severity] || 'pill-gray'}`}>{severity}</span>;
  };
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { identified: 'pill-gray', mitigating: 'pill-blue', resolved: 'pill-green', accepted: 'pill-purple' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!risk) return <div className="empty-state"><p>Risk not found.</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Risk: {risk.title}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Severity</div>
              <div className="detail-value">{getSeverityPill(risk.severity)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(risk.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phase</div>
              <div className="detail-value">{risk.phase_name || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Owner</div>
              <div className="detail-value">{risk.owner || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDate(risk.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{formatDate(risk.updated_at)}</div>
            </div>
            <div className="detail-item detail-full">
              <div className="detail-label">Description</div>
              <div className="detail-value">{risk.description}</div>
            </div>
            {risk.mitigation_plan && (
              <div className="detail-item detail-full">
                <div className="detail-label">Mitigation Plan</div>
                <div className="detail-value">{risk.mitigation_plan}</div>
              </div>
            )}
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Risk</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Severity <span className="required">*</span></label>
                  <select className="form-select" value={editForm.severity || 'medium'} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as RiskUpdate['severity'] })}>
                    {RISK_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={editForm.status || 'identified'} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as RiskUpdate['status'] })}>
                    {RISK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={editForm.phase_id || ''} onChange={(e) => setEditForm({ ...editForm, phase_id: e.target.value || undefined })}>
                  <option value="">None</option>
                  {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Mitigation Plan</label>
                <textarea className="form-textarea" value={editForm.mitigation_plan || ''} onChange={(e) => setEditForm({ ...editForm, mitigation_plan: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input type="text" className="form-input" value={editForm.owner || ''} onChange={(e) => setEditForm({ ...editForm, owner: e.target.value })} />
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