import { useState, useEffect } from 'react';
import { list_test_results, list_components, create_test_result, delete_test_result } from '../api-client';
import type { TestResultResponse, TestResultCreate, TestResultListParams, ComponentResponse } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestResultsPage() {
  const [items, setItems] = useState<TestResultResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestResultCreate>({ component_id: '', test_type: 'unit', result: 'passed', tests_passed: 0, tests_failed: 0 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: TestResultListParams) => {
    setLoading(true);
    try {
      const data = await list_test_results(params);
      setItems(data.items);
      setTotal(data.total);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadComponents = async () => {
      try {
        const data = await list_components({ page_size: 100 });
        setComponents(data.items);
      } catch (e) { console.error(e); }
    };
    loadComponents();
  }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  const openCreate = () => {
    setForm({ component_id: components[0]?.id || '', test_type: 'unit', result: 'passed', tests_passed: 0, tests_failed: 0 });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      const created = await create_test_result(form);
      setItems([created, ...items]);
      setTotal(total + 1);
      setShowModal(false);
      setToast('Test result recorded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(id);
      setItems(items.filter(i => i.id !== id));
      setTotal(total - 1);
      setToast('Test result deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<TestResultResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'test_type', header: 'Test Type' },
    { key: 'result', header: 'Result', render: (_, row) => <span className={`pill pill-${row.result}`}>{row.result}</span> },
    { key: 'tests_passed', header: 'Passed', render: (_, row) => <span style={{ color: 'var(--success)' }}>{row.tests_passed}</span> },
    { key: 'tests_failed', header: 'Failed', render: (_, row) => <span style={{ color: row.tests_failed > 0 ? 'var(--danger)' : 'inherit' }}>{row.tests_failed}</span> },
    { key: 'coverage', header: 'Coverage', render: (_, row) => row.coverage !== null ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div className="progress-bar" style={{ width: 60 }}><div className="progress-fill" style={{ width: `${row.coverage}%` }} /></div>
        <span style={{ fontSize: 12 }}>{row.coverage}%</span>
      </div>
    ) : '-' },
    { key: 'executed_at', header: 'Executed', render: (_, row) => new Date(row.executed_at).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Test</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.component_id || ''} onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined }))}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.test_type || ''} onChange={e => setFilters(f => ({ ...f, test_type: e.target.value as TestResultListParams['test_type'] || undefined }))}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.result || ''} onChange={e => setFilters(f => ({ ...f, result: e.target.value as TestResultListParams['result'] || undefined }))}>
          <option value="">All Results</option>
          {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={items} columns={columns} actions={row => (
            <div className="actions">
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </div>
          )} />
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Record Test Result</span><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Component</label><select className="form-select" value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })}>{components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group"><label className="form-label required">Test Type</label><select className="form-select" value={form.test_type} onChange={e => setForm({ ...form, test_type: e.target.value as TestResultCreate['test_type'] })}>{TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Result</label><select className="form-select" value={form.result} onChange={e => setForm({ ...form, result: e.target.value as TestResultCreate['result'] })}>{TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div className="form-group"><label className="form-label required">Passed</label><input type="number" className="form-input" min="0" value={form.tests_passed} onChange={e => setForm({ ...form, tests_passed: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label required">Failed</label><input type="number" className="form-input" min="0" value={form.tests_failed} onChange={e => setForm({ ...form, tests_failed: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Skipped</label><input type="number" className="form-input" min="0" value={form.tests_skipped || 0} onChange={e => setForm({ ...form, tests_skipped: Number(e.target.value) })} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group"><label className="form-label">Coverage (%)</label><input type="number" className="form-input" min="0" max="100" step="0.1" value={form.coverage || ''} onChange={e => setForm({ ...form, coverage: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label className="form-label">Duration (s)</label><input type="number" className="form-input" min="0" step="0.1" value={form.duration_seconds || ''} onChange={e => setForm({ ...form, duration_seconds: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Error Log</label><textarea className="form-textarea" value={form.error_log || ''} onChange={e => setForm({ ...form, error_log: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.component_id}>{saving ? 'Saving...' : 'Record'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}