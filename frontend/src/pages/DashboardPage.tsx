import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, get_transactions } from '../api-client';
import type { DashboardSummaryResponse, TransactionResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<TransactionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [summaryData, txData] = await Promise.all([
          get_dashboard_summary(),
          get_transactions({ page_size: 5 }),
        ]);
        setSummary(summaryData);
        setRecentTransactions(txData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) {
    return (
      <div>
        <div className="stats-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton skeleton-card" />
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  }
  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);
  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const getTypePillClass = (type: string) => {
    switch (type) {
      case 'credit': return 'pill-green';
      case 'debit': return 'pill-red';
      case 'transfer': return 'pill-blue';
      default: return 'pill-gray';
    }
  };
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'completed': return 'pill-green';
      case 'pending': return 'pill-yellow';
      case 'failed': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/users')}>
          <div className="stat-icon blue">👥</div>
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{summary?.total_users ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/users?status=active')}>
          <div className="stat-icon green">✓</div>
          <div className="stat-label">Active Users</div>
          <div className="stat-value">{summary?.active_users ?? 0}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-icon blue">🏦</div>
          <div className="stat-label">Total Accounts</div>
          <div className="stat-value">{summary?.total_accounts ?? 0}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-icon green">💰</div>
          <div className="stat-label">Total Balance</div>
          <div className="stat-value">{formatCurrency(summary?.total_balance ?? 0)}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-icon blue">📈</div>
          <div className="stat-label">Recent Transactions</div>
          <div className="stat-value">{summary?.recent_transactions_count ?? 0}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-icon orange">⏳</div>
          <div className="stat-label">Pending Transactions</div>
          <div className="stat-value">{summary?.pending_transactions_count ?? 0}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Transactions</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/transactions')}>
            View All Transactions
          </button>
        </div>
        {recentTransactions.length === 0 ? (
          <div className="empty-state">No recent transactions</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((tx) => (
                  <tr key={tx.id} className="clickable" onClick={() => navigate(`/transactions/${tx.id}`)}>
                    <td>{tx.reference_number}</td>
                    <td>{formatDate(tx.transaction_date)}</td>
                    <td><span className={`pill ${getTypePillClass(tx.transaction_type)}`}>{tx.transaction_type}</span></td>
                    <td>{formatCurrency(tx.amount)}</td>
                    <td><span className={`pill ${getStatusPillClass(tx.status)}`}>{tx.status}</span></td>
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