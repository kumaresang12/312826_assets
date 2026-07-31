import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_credit_check } from '../api-client';
import type { CreditCheckResponse, ScoreRange, Decision } from '../types';
function formatDate(dateStr: string): string { return new Date(dateStr).toLocaleDateString('en-IN'); }
function getScoreClass(range: ScoreRange): string { const map: Record<ScoreRange, string> = { poor: 'score-poor', fair: 'score-fair', good: 'score-good', excellent: 'score-excellent' }; return map[range]; }
function getDecisionPill(decision: Decision): string { const map: Record<Decision, string> = { auto_approved: 'pill-green', referred: 'pill-yellow', auto_rejected: 'pill-red' }; return map[decision]; }
export default function CreditCheckPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<CreditCheckResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { const res = await get_credit_check(id); setData(res); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card"><div className="error-text">{error}</div></div>;
  if (!data) return <div className="card"><div className="empty-state">Credit check not found</div></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/applications/${id}`)}>← Back</button>
          <h1 className="page-title">Credit Check Report</h1>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', marginBottom: '1.5rem' }}>
          <div className="credit-score">
            <div className={`score-circle ${getScoreClass(data.score_range)}`}>{data.credit_score}</div>
            <div>
              <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{data.score_range}</div>
              <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>Credit Score</div>
            </div>
          </div>
          <div>
            <span className={`pill ${getDecisionPill(data.decision)}`}>{data.decision.replace(/_/g, ' ')}</span>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item"><span className="detail-label">Bureau</span><span className="detail-value">{data.bureau_name}</span></div>
          <div className="detail-item"><span className="detail-label">DTI Ratio</span><span className="detail-value">{(data.dti_ratio * 100).toFixed(1)}%</span></div>
          <div className="detail-item"><span className="detail-label">FOIR Ratio</span><span className="detail-value">{(data.foir_ratio * 100).toFixed(1)}%</span></div>
          <div className="detail-item"><span className="detail-label">Checked At</span><span className="detail-value">{formatDate(data.checked_at)}</span></div>
        </div>
        <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)' }}>
          <strong>Decision Reason:</strong> {data.decision_reason}
        </div>
        {data.report_url && (
          <div style={{ marginTop: '1rem' }}>
            <a href={data.report_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Download Full Report</a>
          </div>
        )}
      </div>
    </div>
  );
}