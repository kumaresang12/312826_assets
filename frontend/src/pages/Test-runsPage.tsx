import { useState, useEffect } from 'react';
import { list_test_runs, list_test_suites } from '../api-client';
import type { TestRunResponse, TestRunListParams, TestSuiteResponse } from '../types';
import { TEST_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestRunsPage() {
  const [items, setItems] = useState<TestRunResponse[]>([]);
  const [suites, setSuites] = useState<TestSuiteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TestRunListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [runs, s] = await Promise.all([list_test_runs(filters), list_test_suites()]);
      setItems(runs.items);
      setSuites(s.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', running: 'pill-blue', passed: 'pill-green', failed: 'pill-red' };
    return <span className={`pill ${colors[s]}`}>{s}</span>;
  };
  const columns: Column<TestRunResponse>[] = [
    { key: 'test_suite_name', header: 'Test Suite', render: v => <strong>{String(v)}</strong> },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'started_at', header: 'Started', render: v => new Date(String(v)).toLocaleString() },
    { key: 'duration_seconds', header: 'Duration', render: v => v ? `${Number(v).toFixed(1)}s` : '-' },
    { key: 'tests_run', header: 'Tests' },
    { key: 'tests_passed', header: 'Passed', render: v => <span style={{ color: 'var(--accent-green)' }}>{String(v)}</span> },
    { key: 'tests_failed', header: 'Failed', render: v => <span style={{ color: Number(v) > 0 ? 'var(--accent-red)' : 'inherit' }}>{String(v)}</span> },
    { key: 'pass_rate', header: 'Pass Rate', render: v => `${Number(v).toFixed(1)}%` },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Runs</h1>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Test Suite</label>
          <select className="select" value={filters.test_suite_id || ''} onChange={e => setFilters({ ...filters, test_suite_id: e.target.value || undefined })}>
            <option value="">All Suites</option>
            {suites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as TestRunListParams['status'] || undefined })}>
            <option value="">All Statuses</option>
            {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} emptyMessage="No test runs found" />
      </div>
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}