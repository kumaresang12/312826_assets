import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_pending_approvals } from '../api-client';
import type { ClaimResponse } from '../types';
export default function PendingApprovalsPage() {
  const navigate = useNavigate();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_pending_approvals(10);
        setClaims(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  const getPriorityPill = (priority: string) => {
    const colors: Record<string, string> = { standard: 'pill-gray', complex: 'pill-yellow', high_risk: 'pill-red' };
    return <span className={`pill ${colors[priority] || 'pill-gray'}`}>{priority.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pending Approvals</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>← Back to Dashboard</button>
      </div>
      <div className="card">
        {claims.length === 0 ? (
          <div className="empty-state">No pending approvals</div>
        ) : (
          <div className="recent-list">
            {claims.map(c => (
              <div key={c.id} className="recent-item" onClick={() => navigate(`/claims/${c.id}`)}>
                <div className="recent-info">
                  <span className="recent-title">{c.claim_number}</span>
                  <span className="recent-subtitle">{c.policyholder_name} • {formatCurrency(c.claim_amount)} • {c.workflow_stage.replace('_', ' ')}</span>
                </div>
                {getPriorityPill(c.priority)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}