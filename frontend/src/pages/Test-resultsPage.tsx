import { useState, useEffect } from 'react';
import { list_test_results, list_waves, list_components, create_test_result, delete_test_result } from '../api-client';
import type { TestResultResponse, TestResultCreateRequest, WaveResponse, ComponentResponse, TestType, TestStatus } from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TestResultsPage() {
  const [results, setResults] = useState<TestResultResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ wave_id: '', component_id: '', test_type: '' as TestType | '', status: '' as TestStatus | '' });
  const [showModal, setShowModal] = useState(false);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [form, setForm] = useState<TestResultCreateRequest>({ test_type: 'unit', test_suite_name: '', total_tests: 0, passed_tests: 0, failed_tests: 0, skipped_tests: 0, duration_seconds: 0, executed_at: new Date().toISOString().slice(0, 16) });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [resultsData, wavesData, componentsData] = await Promise.all([
        list_test_results({ wave_id: filters.wave_id || undefined, component_id: filters.component_id || undefined, test_type: filters.test_type || undefined, status: filters.status || undefined }),
        list_waves(),
        list_components({ page_size: 100 })
      ]);
      setResults(resultsData.items || []);
      setWaves(wavesData.items || []);
      setComponents(componentsData.items || []);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      const created = await create_test_result({ ...form, executed_at: new Date(form.executed_at).toISOString() });
      setResults([created, ...results]);
      setShowModal(false);
      setForm({ test_type: 'unit', test_suite_name: '', total_tests: 0, passed_tests: 0, failed_tests: 0, skipped_tests: 0, duration_seconds: 0, executed_at: new Date().toISOString().slice(0, 16) });
      setToast('Test result recorded');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(id);
      setResults(results.filter(r => r.id !== id));
      setToast('Test result deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const getPassRateColor = (rate: number) => rate >= 95 ? 'green' : rate >= 80 ? 'yellow' : 'red';
  const statusColors: Record<string, string> = { passed: 'green', failed: 'red', skipped: 'yellow' };
  const columns: Column<TestResultResponse>[] = [
    { key: 'test_suite_name', header: 'Suite', render: v => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'test_type', header: 'Type', render: v => <span className="pill blue">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[String(v)] || 'gray'}`}>{String(v)}</span> },
    { key: 'pass_rate', header: 'Pass Rate', render: v => <span className={`pill ${getPassRateColor(Number(v))}`}>{Number(v).toFixed(1)}%</span> },
    { key: 'total_tests', header: 'Total' },
    { key: 'failed_tests', header: 'Failed', render: v => Number(v) > 0 ? <span style={{ color: 'var(--error)', fontWeight: 500 }}>{String(v)}</span> : '0' },
    { key: 'duration_seconds', header: 'Duration', render: v => `${Number(v).toFixed(2)}s` },
    { key: 'executed_at', header: 'Executed', render: v => new Date(String(v)).toLocaleString() },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Test Results</h1><p className="page-subtitle">Track test execution results</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Test</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id} onChange={e => setFilters({ ...filters, wave_id: e.target.value })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="select" value={filters.component_id} onChange={e => setFilters({ ...filters, component_id: e.target.value })}>
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="select" value={filters.test_type} onChange={e => setFilters({ ...filters, test_type: e.target.value as TestType | '' })}>
            <option value="">All Types</option>
            {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value as TestStatus | '' })}>
            <option value="">All</option>
            {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={results} columns={columns} loading={loading} emptyMessage="No test results found." onRowClick={row => setExpandedRow(expandedRow === row.id ? null : row.id)} actions={row => (
        <button className="action-btn delete" onClick={() => handleDelete(row.id)}>🗑️</button>
      )} />
      {expandedRow && results.find(r => r.id === expandedRow)?.failure_summary && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="card-header">
            <h3 className="card-title">Failure Summary</h3>
            <button className="btn btn-sm btn-secondary" onClick={() => setExpandedRow(null)}>Close</button>
          </div>
          <div className="card-body">
            <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: 13, color: 'var(--error)' }}>
              {results.find(r => r.id === expandedRow)?.failure_summary}
            </pre>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Test Result</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Test Type</label>
                  <select className="form-input" value={form.test_type} onChange={e => setForm({ ...form, test_type: e.target.value as TestType })}>
                    {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Suite Name</label>
                  <input type="text" className="form-input" value={form.test_suite_name} onChange={e => setForm({ ...form, test_suite_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Total Tests</label>
                  <input type="number" className="form-input" min={0} value={form.total_tests} onChange={e => setForm({ ...form, total_tests: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Passed</label>
                  <input type="number" className="form-input" min={0} value={form.passed_tests} onChange={e => setForm({ ...form, passed_tests: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Failed</label>
                  <input type="number" className="form-input" min={0} value={form.failed_tests} onChange={e => setForm({ ...form, failed_tests: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Skipped</label>
                  <input type="number" className="form-input" min={0} value={form.skipped_tests} onChange={e => setForm({ ...form, skipped_tests: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Duration (seconds)</label>
                  <input type="number" className="form-input" min={0} step="0.01" value={form.duration_seconds} onChange={e => setForm({ ...form, duration_seconds: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Executed At</label>
                  <input type="datetime-local" className="form-input" value={form.executed_at} onChange={e => setForm({ ...form, executed_at: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-input" value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-input" value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Failure Summary</label>
                <textarea className="textarea" value={form.failure_summary || ''} onChange={e => setForm({ ...form, failure_summary: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Record</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}