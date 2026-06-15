import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_risk_assessment } from '../api-client';
import type { RiskAssessmentDetailResponse } from '../types';
export default function ApprovePage() {
  const { assessmentId } = useParams<{ assessmentId: string }>();
  const navigate = useNavigate();
  const [assessment, setAssessment] = useState<RiskAssessmentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!assessmentId) return;
    const load = async () => {
      try { const a = await get_risk_assessment(assessmentId); setAssessment(a); }
      catch { }
      finally { setLoading(false); }
    };
    load();
  }, [assessmentId]);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!assessment) return <div className="card"><p>Assessment not found</p></div>;
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN');
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '8px' }}>← Back</button>
          <h1 className="page-title">Risk Assessment Details</h1>
          <p className="page-subtitle">{assessment.application_number}</p>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Assessment Summary</h3></div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Risk Score</div><div className="detail-value" style={{ fontSize: '32px', fontWeight: '700' }}>{assessment.risk_score}</div></div>
            <div className="detail-item"><div className="detail-label">Risk Grade</div><div className="detail-value"><span className="badge badge-info" style={{ fontSize: '18px', padding: '8px 16px' }}>{assessment.risk_grade}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`badge ${assessment.assessment_status === 'COMPLETED' ? 'badge-success' : 'badge-warning'}`}>{assessment.assessment_status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Recommendation</div><div className="detail-value"><span className={`badge ${assessment.recommendation === 'APPROVE' ? 'badge-success' : assessment.recommendation === 'REJECT' ? 'badge-danger' : 'badge-warning'}`}>{assessment.recommendation}</span></div></div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Score Components</h3></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[{ label: 'Credit Score', value: assessment.credit_score_component }, { label: 'Income Stability', value: assessment.income_stability_component }, { label: 'Debt Burden', value: assessment.debt_burden_component }, { label: 'Behavioral', value: assessment.behavioral_component }, { label: 'Fraud Risk', value: assessment.fraud_risk_component }].map(c => (
              <div key={c.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-sm)' }}>
                <span>{c.label}</span>
                <span style={{ fontWeight: '600' }}>{c.value.toFixed(1)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Flags</h3></div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Fraud Flag</div><div className="detail-value">{assessment.fraud_flag ? <span className="badge badge-danger">⚠️ Flagged</span> : <span className="badge badge-success">Clear</span>}</div></div>
            <div className="detail-item"><div className="detail-label">Duplicate Application</div><div className="detail-value">{assessment.duplicate_application_flag ? <span className="badge badge-warning">Yes</span> : <span className="badge badge-success">No</span>}</div></div>
          </div>
          {assessment.fraud_indicators && assessment.fraud_indicators.length > 0 && (
            <div style={{ marginTop: '16px' }}>
              <div className="detail-label">Fraud Indicators</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                {assessment.fraud_indicators.map((ind, i) => <span key={i} className="badge badge-danger">{ind}</span>)}
              </div>
            </div>
          )}
        </div>
        {assessment.credit_score && (
          <div className="card">
            <div className="card-header"><h3 className="card-title">Credit Score Details</h3></div>
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Bureau</div><div className="detail-value">{assessment.credit_score.bureau}</div></div>
              <div className="detail-item"><div className="detail-label">Score</div><div className="detail-value">{assessment.credit_score.score}</div></div>
              <div className="detail-item"><div className="detail-label">Band</div><div className="detail-value"><span className="badge badge-info">{assessment.credit_score.score_band}</span></div></div>
              <div className="detail-item"><div className="detail-label">Active Accounts</div><div className="detail-value">{assessment.credit_score.active_accounts}</div></div>
              <div className="detail-item"><div className="detail-label">Total Outstanding</div><div className="detail-value amount">{formatCurrency(assessment.credit_score.total_outstanding)}</div></div>
              <div className="detail-item"><div className="detail-label">Overdue Accounts</div><div className="detail-value">{assessment.credit_score.overdue_accounts}</div></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}