import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_review, submit_review_decision } from '../api-client';
import type { ReviewResponse, ReviewDecisionCreate, DecisionType } from '../types';
import { DECISION_TYPE_OPTIONS } from '../types';

export default function ReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [review, setReview] = useState<ReviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [decision, setDecision] = useState<ReviewDecisionCreate>({
    decision_type: 'approve',
    notes: '',
    conditions: null,
    rejection_reasons: null
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_review(id);
        setReview(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSubmitDecision = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await submit_review_decision(id, decision);
      setToast('Decision submitted');
      navigate('/reviews');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };

  const getPriorityPill = (priority: string) => {
    const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', urgent: 'pill-red' };
    return <span className={`pill ${map[priority] || 'pill-gray'}`}>{priority}</span>;
  };

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDateTime = (date: string) => new Date(date).toLocaleString('en-US');

  if (loading) return <div className="loading">Loading review...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!review) return null;

  const app = review.application;

  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate('/reviews')} style={{ marginRight: '1rem' }}>← Back</button>
          <span className="page-title">Review</span>
          <span style={{ marginLeft: '1rem' }}>{getStatusPill(review.status)}</span>
          <span style={{ marginLeft: '0.5rem' }}>{getPriorityPill(review.priority)}</span>
          {review.is_sla_breached && <span className="sla-breach" style={{ marginLeft: '1rem' }}>⚠️ SLA Breached</span>}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">Application Details</div>
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Application #</div>
                <div className="detail-value">{app?.application_number || 'N/A'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Applicant</div>
                <div className="detail-value">{app ? `${app.first_name} ${app.last_name}` : 'N/A'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Email</div>
                <div className="detail-value">{app?.email || 'N/A'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Loan Amount</div>
                <div className="detail-value">{app ? formatCurrency(app.loan_amount) : 'N/A'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Loan Purpose</div>
                <div className="detail-value">{app?.loan_purpose.replace('_', ' ') || 'N/A'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Annual Income</div>
                <div className="detail-value">{app ? formatCurrency(app.annual_income) : 'N/A'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Credit Score</div>
                <div className="detail-value">{app?.credit_score ?? 'N/A'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Risk Tier</div>
                <div className="detail-value">{app?.risk_tier?.replace('_', ' ') || 'N/A'}</div>
              </div>
            </div>
            {app && (
              <button className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={() => navigate(`/applications/${app.id}`)}>
                View Full Application
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">Review Information</div>
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Review Type</div>
                <div className="detail-value">{review.review_type.replace('_', ' ')}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Reviewer</div>
                <div className="detail-value">{review.reviewer_name || 'Unassigned'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">SLA Due</div>
                <div className="detail-value">{formatDateTime(review.sla_due_at)}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Created</div>
                <div className="detail-value">{formatDateTime(review.created_at)}</div>
              </div>
              {review.started_at && (
                <div className="detail-item">
                  <div className="detail-label">Started</div>
                  <div className="detail-value">{formatDateTime(review.started_at)}</div>
                </div>
              )}
              {review.completed_at && (
                <div className="detail-item">
                  <div className="detail-label">Completed</div>
                  <div className="detail-value">{formatDateTime(review.completed_at)}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {review.status !== 'completed' && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header">Submit Decision</div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label required">Decision</label>
              <select
                className="form-input"
                style={{ maxWidth: '200px' }}
                value={decision.decision_type}
                onChange={e => setDecision(d => ({ ...d, decision_type: e.target.value as DecisionType }))}
              >
                {DECISION_TYPE_OPTIONS.map(t => (
                  <option key={t} value={t}>{t === 'approve' ? '✓ Approve' : t === 'reject' ? '✗ Reject' : '? Request Info'}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Notes</label>
              <textarea
                className="form-input"
                rows={4}
                value={decision.notes}
                onChange={e => setDecision(d => ({ ...d, notes: e.target.value }))}
                placeholder="Provide detailed reasoning for your decision..."
              />
            </div>
            {decision.decision_type === 'approve' && (
              <div className="form-group">
                <label className="form-label">Conditions (if any)</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={decision.conditions || ''}
                  onChange={e => setDecision(d => ({ ...d, conditions: e.target.value || null }))}
                  placeholder="List any conditions for approval..."
                />
              </div>
            )}
            {decision.decision_type === 'reject' && (
              <div className="form-group">
                <label className="form-label">Rejection Reasons</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={(decision.rejection_reasons || []).join('\n')}
                  onChange={e => setDecision(d => ({ ...d, rejection_reasons: e.target.value ? e.target.value.split('\n').filter(r => r.trim()) : null }))}
                  placeholder="One reason per line..."
                />
              </div>
            )}
            <button
              className="btn btn-primary"
              onClick={handleSubmitDecision}
              disabled={submitting || !decision.notes.trim()}
            >
              {submitting ? 'Submitting...' : 'Submit Decision'}
            </button>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}