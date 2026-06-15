import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_test_runs } from '../api-client';
import type { TestRunResponse } from '../types';
import { TEST_STATUS_OPTIONS } from '../types';

const statusColors: Record<string, string> = { pending: 'badge-gray', running: 'badge-blue', passed: 'badge-green', failed: 'badge-red' };

function TestRunsPage() {
  const [data, setData] = useState<TestRunResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await get_test_runs({ status: statusFilter || undefined, page });
        setData(res.items);
        setTotalPages(res.total_pages);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [statusFilter, page]);

  const columns: Column<TestRunResponse>[] = [
    { key: 'suite_name', header: 'Suite' },
    { key: 'status', header: 'Status', render: (v) => <span className={`badge ${statusColors[v as string]}`}>{v as string}</span> },
    { key: 'started_at', header: 'Started', render: (v) => new Date(v as string).toLocaleString() },
    { key: 'duration_ms', header: 'Duration', render: (v) => v ? `${(Number(v) / 1000).toFixed(2)}s` : '-' },
    { key: 'passed_assertions', header: 'Passed' },
    { key: 'failed_assertions', header: 'Failed', render: (v) => <span style={{ color: Number(v) > 0 ? 'var(--color-error)' : 'inherit' }}>{v as number}</span> },
  ];

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Test Runs</h1><p className="page-subtitle">Test execution history</p></div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={data} columns={columns} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>←</button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => (
            <button key={i + 1} className={`pagination-btn ${page === i + 1 ? 'active' : ''}`} onClick={() => setPage(i + 1)}>{i + 1}</button>
          ))}
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>→</button>
        </div>
      )}
      {toast && <div className="toast error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}

export default TestRunsPage;