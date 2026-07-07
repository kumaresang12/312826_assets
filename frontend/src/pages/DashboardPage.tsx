import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_summary } from '../api-client'
import type { DashboardSummary } from '../types'
import DataTable, { Column } from '../components/DataTable'

function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadSummary = async () => {
      try {
        const data = await get_dashboard_summary();
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadSummary();
  }, []);

  const transactionColumns: Column<any>[] = [
    { key: 'created_at', header: 'Date', render: (value) => new Date(String(value)).toLocaleDateString() },
    { key: 'description', header: 'Description' },
    { key: 'transaction_type', header: 'Type', render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span> },
    { key: 'amount', header: 'Amount', render: (value) => `$${Number(value).toFixed(2)}` },
    { key: 'status', header: 'Status', render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span> }
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <span>Loading dashboard...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="card">
          <div className="card-body">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome to your HDFC Banking dashboard</p>
      </div>

      {summary && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{summary.total_accounts}</div>
              <div className="stat-label">Total Accounts</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">${summary.total_balance.toFixed(2)}</div>
              <div className="stat-label">Total Balance</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{summary.recent_transactions_count}</div>
              <div className="stat-label">Recent Transactions</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{summary.pending_payments_count}</div>
              <div className="stat-label">Pending Payments</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
            <button className="btn" onClick={() => navigate('/accounts')}>
              View All Accounts
            </button>
            <button className="btn btn-success" onClick={() => navigate('/payments/new')}>
              New Payment
            </button>
          </div>

          {summary.recent_transactions && summary.recent_transactions.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Recent Transactions</h2>
              </div>
              <div className="card-body" style={{ padding: '0' }}>
                <DataTable
                  data={summary.recent_transactions}
                  columns={transactionColumns}
                  onRowClick={(transaction) => navigate(`/transactions/${transaction.id}`)}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default DashboardPage;