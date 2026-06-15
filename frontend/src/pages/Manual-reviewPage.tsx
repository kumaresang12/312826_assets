import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_risk_assessment, submit_manual_review } from '../api-client';
import type { RiskAssessmentResponse, ManualReviewCreate, RiskGrade, ManualReviewDecision } from '../types';
import { RISK_GRADE_OPTIONS, MANUAL_REVIEW_DECISION_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const getGradePill = (grade: RiskGrade) => {
  const colors: Record<RiskGrade, string> = { A: 'pill-green', B: 'pill-green', C: 'pill-yellow', D: 'pill-orange', E: 'pill-red', F: 'pill-red' };
  return <span className={`pill ${colors[grade]}`}>Grade {grade}</span>;
};
export default function ManualReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [assessment, setAssessment] = useState<RiskAssessmentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [form, setForm] = useState<ManualReviewCreate>({ decision: 'approve', reviewer_notes: '' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_risk_assessment(id);
      setAssessment(data);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await submit_manual_review(id, form);
      setAssessment(updated);
      setShowModal(false);
      setToast({ type: 'success', message: 'Manual review submitted' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!assessment) return <div className="alert alert-danger">Assessment not found</div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/risk-assessments')}>← Back to Risk Assessments</button>
      <div className="page-header">
        <div><h1 className="page-title">Risk Assessment</h1><p className="page-subtitle">{assessment.id.slice(0, 8)}...</p></div>
        <div className="flex gap-2">
          {assessment.manual_review_required && assessment.assessment_status !== 'completed' && <button className="btn btn-primary" onClick={() => setShowModal(true)}>Submit Manual Review</button>}
          <button className="btn btn-secondary" onClick={() => navigate(`/applications/${assessment.application_id}`)}>View Application</button>
        </div>
      </div>
      {assessment.fraud_flags.length > 0 && (
        <div className="alert alert-danger">
          <span>⚠️</span>
          <div><strong>Fraud Flags Detected:</strong> {assessment.fraud_flags.join(', ')}</div>
        </div>
      )}
      {assessment.manual_review_required && <div className="alert alert-warning"><span>👁️</span><div><strong>Manual Review Required:</strong> {assessment.manual_review_reason || 'Review required'}</div></div>}
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Application ID</div><div className="detail-value">{assessment.application_id.slice(0, 8)}...</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${assessment.assessment_status === 'completed' ? 'pill-green' : assessment.assessment_status === 'failed' ? 'pill-red' : 'pill-yellow'}`}>{assessment.assessment_status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Risk Grade</div><div className="detail-value">{getGradePill(assessment.risk_grade)}</div></div>
          <div className="detail-item"><div className="detail-label">Credit Score</div><div className="detail-value">{assessment.credit_score ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Credit Source</div><div className="detail-value">{assessment.credit_score_source ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Risk Score</div><div className="detail-value">{assessment.risk_score}</div></div>
          <div className="detail-item"><div className="detail-label">Fraud Score</div><div className="detail-value">{assessment.fraud_score}</div></div>
          <div className="detail-item"><div className="detail-label">Debt to Income</div><div className="detail-value">{(assessment.debt_to_income_ratio * 100).toFixed(1)}%</div></div>
          <div className="detail-item"><div className="detail-label">Employment Stability</div><div className="detail-value">{assessment.employment_stability_score}/100</div></div>
          <div className="detail-item"><div className="detail-label">Is Duplicate</div><div className="detail-value">{assessment.is_duplicate ? 'Yes' : 'No'}</div></div>
          <div className="detail-item"><div className="detail-label">Income Verified</div><div className="detail-value">{assessment.income_verified ? '✅' : '❌'}</div></div>
          <div className="detail-item"><div className="detail-label">Employment Verified</div><div className="detail-value">{assessment.employment_verified ? '✅' : '❌'}</div></div>
          <div className="detail-item"><div className="detail-label">Assessed At</div><div className="detail-value">{assessment.assessed_at ? formatDate(assessment.assessed_at) : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(assessment.created_at)}</div></div>
          {assessment.reviewer_notes && <div className="detail-item" style={{ gridColumn: '1/-1' }}><div className="detail-label">Reviewer Notes</div><div className="detail-value">{assessment.reviewer_notes}</div></div>}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Manual Review</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full-width"><label className="form-label">Decision <span className="required">*</span></label><select className="select" value={form.decision} onChange={e => setForm({ ...form, decision: e.target.value as ManualReviewDecision })}>{MANUAL_REVIEW_DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                <div className="form-group full-width"><label className="form-label">Reviewer Notes <span className="required">*</span></label><textarea className="textarea" value={form.reviewer_notes} onChange={e => setForm({ ...form, reviewer_notes: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Adjusted Risk Score</label><input type="number" className="input" min={0} max={1000} value={form.adjusted_risk_score ?? ''} onChange={e => setForm({ ...form, adjusted_risk_score: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label className="form-label">Adjusted Risk Grade</label><select className="select" value={form.adjusted_risk_grade || ''} onChange={e => setForm({ ...form, adjusted_risk_grade: e.target.value as RiskGrade || undefined })}><option value="">No change</option>{RISK_GRADE_OPTIONS.map(g => <option key={g} value={g}>Grade {g}</option>)}</select></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.reviewer_notes}>{submitting ? 'Submitting...' : 'Submit Review'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}