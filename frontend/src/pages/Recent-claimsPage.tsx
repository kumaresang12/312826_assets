import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_recent_claims } from '../api-client';
import type { ClaimResponse } from '../types';
export default function RecentClaimsPage() {
  const navigate = useNavigate();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_recent_claims(10);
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
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      submitted: 'pill-blue', in_review: 'pill-yellow', pending_approval: 'pill-orange',
      approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple', appealed: 'pill-cyan',
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Recent Claims</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>← Back to Dashboard</button>
      </div>
      <div className="card">
        {claims.length === 0 ? (
          <div className="empty-state">No recent claims</div>
        ) : (
          <div className="recent-list">
            {claims.map(c => (
              <div key={c.id} className="recent-item" onClick={() => navigate(`/claims/${c.id}`)}>
                <div className="recent-info">
                  <span className="recent-title">{c.claim_number}</span>
                  <span className="recent-subtitle">{c.policyholder_name} • {formatCurrency(c.claim_amount)} • {c.service_date}</span>
                </div>
                {getStatusPill(c.status)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}