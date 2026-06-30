import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_portfolio_summary } from '../api-client';
import type { PortfolioSummary, Transfer, TransferStatus } from '../types';

function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
}
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: TransferStatus) {
  const colors: Record<TransferStatus, string> = { pending: 'pill-yellow', processing: 'pill-blue', completed: 'pill-green', failed: 'pill-red', cancelled: 'pill-gray' };
  return <span className={`pill ${colors[status]}`}>{status}</span>;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_portfolio_summary();
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!summary) return <div className="empty-state"><p>No data available</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Balance</div>
          <div className="stat-value primary">{formatCurrency(summary.total_balance)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Accounts</div>
          <div className="stat-value">{summary.total_accounts}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Transfers</div>
          <div className="stat-value">{summary.pending_transfers_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Amount</div>
          <div className="stat-value">{formatCurrency(summary.pending_transfers_amount)}</div>
        </div>
      </div>
      <div className="card">
        <div className="section-header">
          <h3 className="section-title">Accounts by Type</h3>
          <button className="link" onClick={() => navigate('/accounts')}>View All Accounts →</button>
        </div>
        <div className="stats-grid">
          {summary.accounts_by_type.map((item) => (
            <div key={item.account_type} className="stat-card">
              <div className="stat-label" style={{ textTransform: 'capitalize' }}>{item.account_type}</div>
              <div className="stat-value">{item.count}</div>
              <div style={{ fontSize: '14px', color: 'var(--gray-500)', marginTop: '4px' }}>{formatCurrency(item.total_balance)}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <div className="section-header">
          <h3 className="section-title">Recent Transfers</h3>
          <button className="link" onClick={() => navigate('/transfers')}>View All Transfers →</button>
        </div>
        {summary.recent_transfers.length === 0 ? (
          <div className="empty-state">No recent transfers</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Transfer #</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {summary.recent_transfers.map((transfer: Transfer) => (
                  <tr key={transfer.id} style={{ cursor: 'pointer' }} onClick={() => navigate('/transfers')}>
                    <td>{transfer.transfer_number}</td>
                    <td>{formatCurrency(transfer.amount, transfer.currency)}</td>
                    <td>{getStatusPill(transfer.status)}</td>
                    <td>{formatDate(transfer.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}