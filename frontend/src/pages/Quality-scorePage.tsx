import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_lead, get_lead_quality_score, get_lead_assignment_history, update_lead, delete_lead } from '../api-client';
import type { LeadResponse, LeadUpdate, QualityScoreBreakdown, AssignmentHistoryResponse, LeadStatus, Industry, LeadSource, BudgetRange, Timeline, ProductInterest, DecisionAuthority } from '../types';
import { LEAD_STATUS_OPTIONS, INDUSTRY_OPTIONS, LEAD_SOURCE_OPTIONS, BUDGET_RANGE_OPTIONS, TIMELINE_OPTIONS, PRODUCT_INTEREST_OPTIONS, DECISION_AUTHORITY_OPTIONS } from '../types';
const getStatusPillClass = (status: LeadStatus): string => {
  const map: Record<LeadStatus, string> = { new: 'pill-gray', pending_review: 'pill-yellow', in_progress: 'pill-blue', qualified: 'pill-green', disqualified: 'pill-red' };
  return map[status] || 'pill-gray';
};
const getScoreClass = (score: number): string => {
  if (score >= 70) return 'score-high';
  if (score >= 50) return 'score-medium';
  return 'score-low';
};
export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [lead, setLead] = useState<LeadResponse | null>(null);
  const [qualityScore, setQualityScore] = useState<QualityScoreBreakdown | null>(null);
  const [history, setHistory] = useState<AssignmentHistoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<LeadUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [leadData, scoreData, historyData] = await Promise.all([
        get_lead(id),
        get_lead_quality_score(id),
        get_lead_assignment_history(id),
      ]);
      setLead(leadData);
      setQualityScore(scoreData);
      setHistory(historyData);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  const openEditModal = () => {
    if (!lead) return;
    setEditForm({
      full_name: lead.full_name,
      email: lead.email,
      phone: lead.phone,
      company_name: lead.company_name,
      industry: lead.industry as Industry,
      lead_source: lead.lead_source as LeadSource,
      budget_range: lead.budget_range as BudgetRange,
      timeline: lead.timeline as Timeline,
      product_interest: lead.product_interest as ProductInterest,
      decision_authority: lead.decision_authority as DecisionAuthority,
      qualification_notes: lead.qualification_notes,
      status: lead.status,
    });
    setEditModalOpen(true);
  };
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_lead(id, editForm);
      setToast({ message: 'Lead updated successfully', type: 'success' });
      setEditModalOpen(false);
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this lead?')) return;
    try {
      await delete_lead(id);
      setToast({ message: 'Lead deleted', type: 'success' });
      setTimeout(() => navigate('/leads'), 1000);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  if (loading) return <div className="card">Loading lead details...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!lead) return <div className="card">Lead not found</div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
      <div className="page-header">
        <h1 className="page-title">{lead.company_name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Lead Information</h2>
              <span className={`pill ${getStatusPillClass(lead.status)}`}>{lead.status.replace(/_/g, ' ')}</span>
            </div>
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Full Name</div><div className="detail-value">{lead.full_name}</div></div>
              <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{lead.email}</div></div>
              <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{lead.phone}</div></div>
              <div className="detail-item"><div className="detail-label">Company</div><div className="detail-value">{lead.company_name}</div></div>
              <div className="detail-item"><div className="detail-label">Industry</div><div className="detail-value">{lead.industry}</div></div>
              <div className="detail-item"><div className="detail-label">Lead Source</div><div className="detail-value">{lead.lead_source.replace(/_/g, ' ')}</div></div>
              <div className="detail-item"><div className="detail-label">Budget Range</div><div className="detail-value">{lead.budget_range.replace(/_/g, ' ')}</div></div>
              <div className="detail-item"><div className="detail-label">Timeline</div><div className="detail-value">{lead.timeline.replace(/_/g, ' ')}</div></div>
              <div className="detail-item"><div className="detail-label">Product Interest</div><div className="detail-value">{lead.product_interest.replace(/_/g, ' ')}</div></div>
              <div className="detail-item"><div className="detail-label">Decision Authority</div><div className="detail-value">{lead.decision_authority.replace(/_/g, ' ')}</div></div>
              <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{lead.assigned_to_name || '—'}</div></div>
              <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(lead.created_at).toLocaleString()}</div></div>
            </div>
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-label">Qualification Notes</div>
              <p style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>{lead.qualification_notes}</p>
            </div>
          </div>
          <h3 className="section-title">Assignment History</h3>
          {history.length === 0 ? (
            <div className="card"><p style={{ color: 'var(--text-muted)' }}>No assignment history</p></div>
          ) : (
            history.map((h) => (
              <div key={h.id} className="history-item">
                <div className="history-header">
                  <span className="history-title">{h.previous_owner_name || 'Unassigned'} → {h.new_owner_name}</span>
                  <span className="history-date">{new Date(h.created_at).toLocaleString()}</span>
                </div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  <div>Reason: {h.assignment_reason.replace(/_/g, ' ')}</div>
                  <div>Assigned by: {h.assigned_by_name}</div>
                  {h.assignment_notes && <div style={{ marginTop: '0.5rem' }}>{h.assignment_notes}</div>}
                </div>
              </div>
            ))
          )}
        </div>
        <div>
          {qualityScore && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>Quality Score</h3>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                <span className={`score-badge ${getScoreClass(qualityScore.total_score)}`} style={{ width: 80, height: 80, fontSize: '1.5rem' }}>
                  {qualityScore.total_score}
                </span>
              </div>
              <div style={{ fontSize: '0.875rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                  <span>Field Completeness</span><span>{qualityScore.field_completeness_score}/40</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                  <span>Budget</span><span>{qualityScore.budget_score}/25</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                  <span>Timeline</span><span>{qualityScore.timeline_score}/20</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}>
                  <span>Authority</span><span>{qualityScore.authority_score}/15</span>
                </div>
              </div>
              {qualityScore.missing_fields.length > 0 && (
                <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#fef3c7', borderRadius: 'var(--radius)', fontSize: '0.875rem' }}>
                  <div style={{ fontWeight: 500, color: '#92400e' }}>Missing fields:</div>
                  <ul style={{ marginLeft: '1rem', marginTop: '0.25rem', color: '#92400e' }}>
                    {qualityScore.missing_fields.map((f) => <li key={f}>{f.replace(/_/g, ' ')}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <span className="modal-title">Edit Lead</span>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input type="text" className="form-input" value={editForm.full_name || ''} onChange={(e) => setEditForm((p) => ({ ...p, full_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={editForm.email || ''} onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Company Name</label>
                  <input type="text" className="form-input" value={editForm.company_name || ''} onChange={(e) => setEditForm((p) => ({ ...p, company_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Industry</label>
                  <select className="form-select" value={editForm.industry || ''} onChange={(e) => setEditForm((p) => ({ ...p, industry: e.target.value as Industry }))}>
                    <option value="">Select</option>
                    {INDUSTRY_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Lead Source</label>
                  <select className="form-select" value={editForm.lead_source || ''} onChange={(e) => setEditForm((p) => ({ ...p, lead_source: e.target.value as LeadSource }))}>
                    <option value="">Select</option>
                    {LEAD_SOURCE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Budget Range</label>
                  <select className="form-select" value={editForm.budget_range || ''} onChange={(e) => setEditForm((p) => ({ ...p, budget_range: e.target.value as BudgetRange }))}>
                    <option value="">Select</option>
                    {BUDGET_RANGE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Timeline</label>
                  <select className="form-select" value={editForm.timeline || ''} onChange={(e) => setEditForm((p) => ({ ...p, timeline: e.target.value as Timeline }))}>
                    <option value="">Select</option>
                    {TIMELINE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Product Interest</label>
                  <select className="form-select" value={editForm.product_interest || ''} onChange={(e) => setEditForm((p) => ({ ...p, product_interest: e.target.value as ProductInterest }))}>
                    <option value="">Select</option>
                    {PRODUCT_INTEREST_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Decision Authority</label>
                  <select className="form-select" value={editForm.decision_authority || ''} onChange={(e) => setEditForm((p) => ({ ...p, decision_authority: e.target.value as DecisionAuthority }))}>
                    <option value="">Select</option>
                    {DECISION_AUTHORITY_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value as LeadStatus }))}>
                  {LEAD_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Qualification Notes</label>
                <textarea className="form-textarea" value={editForm.qualification_notes || ''} onChange={(e) => setEditForm((p) => ({ ...p, qualification_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}