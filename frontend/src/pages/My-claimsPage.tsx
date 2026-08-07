import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_my_claims_summary } from '../api-client';
import type { MyClaimsSummary, ExpenseClaimStatus } from '../types';
export default function MyClaimsPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<MyClaimsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [employeeId, setEmployeeId] = useState('');
  useEffect(() => { if (employeeId) loadData(); }, [employeeId]);
  const loadData = async () => {
    setLoading(true);
    try { const data = await get_my_claims_summary(employeeId); setSummary(data); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;
  const getStatusPillClass = (status: ExpenseClaimStatus) => {
    const map: Record<ExpenseClaimStatus, string> = { DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', VALIDATING: 'pill-yellow', POLICY_REVIEW: 'pill-orange', PENDING_APPROVAL: 'pill-purple', APPROVED: 'pill-green', REJECTED: 'pill-red', PROCESSING: 'pill-cyan', PAID: 'pill-emerald' };
    return map[status] || 'pill-gray';
  };
  return (
    <div>
      <div className="page-header"><h1 className="page-title">My Claims Summary</h1></div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Enter Employee ID" value={employeeId} onChange={e => setEmployeeId(e.target.value)} />
        <button className="btn btn-primary" onClick={loadData} disabled={!employeeId}>Load</button>
      </div>
      {loading && employeeId && <div className="loading">Loading...</div>}
      {error && <div className="empty-state"><p>Error: {error}</p></div>}
      {summary && (
        <>
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-label">Drafts</div><div className="stat-value">{summary.draft_count}</div></div>
            <div className="stat-card"><div className="stat-label">Submitted</div><div className="stat-value">{summary.submitted_count}</div></div>
            <div className="stat-card"><div className="stat-label">Pending Approval</div><div className="stat-value">{summary.pending_approval_count}</div><div className="stat-subtext">{formatCurrency(summary.total_pending_amount)}</div></div>
            <div className="stat-card"><div className="stat-label">Approved</div><div className="stat-value">{summary.approved_count}</div></div>
            <div className="stat-card"><div className="stat-label">Rejected</div><div className="stat-value">{summary.rejected_count}</div></div>
            <div className="stat-card"><div className="stat-label">Paid</div><div className="stat-value">{summary.paid_count}</div><div className="stat-subtext">{formatCurrency(summary.total_paid_this_year)} this year</div></div>
          </div>
          <div className="card">
            <div className="card-header">Recent Claims</div>
            <div className="card-body" style={{ padding: 0 }}>
              <div className="table-container">
                <table>
                  <thead><tr><th>Claim #</th><th>Description</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
                  <tbody>
                    {summary.recent_claims.length === 0 ? (
                      <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>No recent claims</td></tr>
                    ) : (
                      summary.recent_claims.map(claim => (
                        <tr key={claim.id} className="clickable" onClick={() => navigate(`/claims/${claim.id}`)}>
                          <td>{claim.claim_number}</td>
                          <td>{claim.description}</td>
                          <td className="amount">{formatCurrency(claim.total_amount)}</td>
                          <td><span className={`pill ${getStatusPillClass(claim.status)}`}>{claim.status}</span></td>
                          <td>{new Date(claim.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
      {!summary && !loading && !error && <div className="empty-state"><p>Enter your Employee ID to view your claims summary</p></div>}
    </div>
  );
}