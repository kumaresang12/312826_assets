import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_candidate, update_candidate } from '../api-client';
import type { Candidate, CandidateUpdate } from '../types';
import { CANDIDATE_STATUS_OPTIONS, CANDIDATE_TYPE_OPTIONS, REGION_OPTIONS, STAGE_OPTIONS } from '../types';
export default function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState<CandidateUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_candidate(id);
        setCandidate(data);
        setForm({
          name: data.name, email: data.email, candidate_type: data.candidate_type,
          region: data.region, status: data.status, current_stage: data.current_stage,
          position_title: data.position_title, is_internal: data.is_internal,
          is_silver_medalist: data.is_silver_medalist, has_legal_hold: data.has_legal_hold
        });
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const data = await update_candidate(id, form);
      setCandidate(data);
      setShowEdit(false);
      showToast('Candidate updated');
    } catch (e) { showToast((e as Error).message); }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-blue', rejected: 'pill-red', hired: 'pill-green', withdrawn: 'pill-gray' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!candidate) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Candidate Details</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Basic Information</div>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{candidate.name}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{candidate.email}</span></div>
          <div className="detail-row"><span className="detail-label">Position</span><span className="detail-value">{candidate.position_title}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(candidate.status)}</span></div>
          <div className="detail-row"><span className="detail-label">Stage</span><span className="detail-value">{candidate.current_stage.replace(/_/g, ' ')}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Classification</div>
          <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{candidate.candidate_type}</span></div>
          <div className="detail-row"><span className="detail-label">Region</span><span className="detail-value">{candidate.region}</span></div>
          <div className="detail-row"><span className="detail-label">Internal</span><span className="detail-value">{candidate.is_internal ? 'Yes' : 'No'}</span></div>
          <div className="detail-row"><span className="detail-label">Silver Medalist</span><span className="detail-value">{candidate.is_silver_medalist ? 'Yes' : 'No'}</span></div>
          <div className="detail-row"><span className="detail-label">Legal Hold</span><span className="detail-value">{candidate.has_legal_hold ? 'Yes' : 'No'}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">IDs & Timestamps</div>
          <div className="detail-row"><span className="detail-label">ATS ID</span><span className="detail-value">{candidate.ats_candidate_id}</span></div>
          <div className="detail-row"><span className="detail-label">Employee ID</span><span className="detail-value">{candidate.employee_id || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Referrer ID</span><span className="detail-value">{candidate.referrer_employee_id || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(candidate.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(candidate.updated_at).toLocaleString()}</span></div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Candidate</h3>
              <button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                    {CANDIDATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-input" value={form.candidate_type || ''} onChange={e => setForm({ ...form, candidate_type: e.target.value as typeof form.candidate_type })}>
                    {CANDIDATE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Region</label>
                  <select className="form-input" value={form.region || ''} onChange={e => setForm({ ...form, region: e.target.value as typeof form.region })}>
                    {REGION_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Stage</label>
                  <select className="form-input" value={form.current_stage || ''} onChange={e => setForm({ ...form, current_stage: e.target.value as typeof form.current_stage })}>
                    {STAGE_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Position</label>
                <input className="form-input" value={form.position_title || ''} onChange={e => setForm({ ...form, position_title: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}