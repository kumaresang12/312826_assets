import { useState, useEffect } from 'react';
import { get_login_history } from '../api-client';
import DataTable from '../components/DataTable';
import type { LoginAttempt, LoginHistoryResponse } from '../types';
import type { Column } from '../components/DataTable';

export default function LoginHistoryPage() {
  const [data, setData] = useState<LoginHistoryResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const pageSize = 10;

  useEffect(() => {
    const loadHistory = async () => {
      setLoading(true);
      try {
        const res = await get_login_history({ page, page_size: pageSize });
        setData(res);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, [page]);

  const columns: Column<LoginAttempt>[] = [
    {
      key: 'attempted_at',
      header: 'Date/Time',
      render: (value) => new Date(value as string).toLocaleString()
    },
    {
      key: 'ip_address',
      header: 'IP Address'
    },
    {
      key: 'user_agent',
      header: 'Device/Browser',
      render: (value) => {
        const ua = value as string | null;
        if (!ua) return '—';
        if (ua.includes('Chrome')) return '🌐 Chrome';
        if (ua.includes('Firefox')) return '🦊 Firefox';
        if (ua.includes('Safari')) return '🧭 Safari';
        if (ua.includes('Edge')) return '🔷 Edge';
        return ua.substring(0, 30) + '...';
      }
    },
    {
      key: 'success',
      header: 'Status',
      render: (value) => (
        <span className={value ? 'status-success' : 'status-failed'}>
          {value ? '✓ Success' : '✗ Failed'}
        </span>
      )
    },
    {
      key: 'failure_reason',
      header: 'Failure Reason',
      render: (value, row) => {
        if (row.success) return '—';
        const reason = value as string | null;
        if (!reason) return '—';
        const labels: Record<string, string> = {
          invalid_credentials: 'Invalid credentials',
          account_locked: 'Account locked',
          email_not_verified: 'Email not verified'
        };
        return <span style={{ color: 'var(--text-muted)' }}>{labels[reason] || reason}</span>;
      }
    }
  ];

  const totalPages = data ? Math.ceil(data.total / pageSize) : 0;

  return (
    <div className="security-card">
      <h2>Login History</h2>
      {error && <div className="alert alert-error">{error}</div>}
      {loading ? (
        <div className="spinner" style={{ margin: '2rem auto' }}></div>
      ) : (
        <>
          <DataTable<LoginAttempt>
            data={data?.items || []}
            columns={columns}
            emptyMessage="No login attempts recorded"
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button onClick={() => setPage(p => p - 1)} disabled={page === 1}>
                ← Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button onClick={() => setPage(p => p + 1)} disabled={page >= totalPages}>
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}