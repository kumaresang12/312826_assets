import { useState, useEffect } from 'react';
import { list_test_results, create_test_result, delete_test_result, list_components } from '../api-client';
import type { TestResultResponse, TestResultCreate, TestResultListParams, ComponentResponse } from '../types';
import { TEST_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: string) => {
  switch (s) {
    case 'passed': return 'pill-green';
    case 'failed': return 'pill-red';
    case 'skipped': return 'pill-gray';
    default: return 'pill-gray';
  }
};
export default function TestResultsPage() {
  const [items, setItems] = useState<TestResultResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [filters, setFilters] = useState<TestResultListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModal, setDetailModal] = useState<TestResultResponse | null>(null);
  const [form, setForm] = useState<TestResultCreate>({
    component_id: '',
    test_suite_name: '',
    status: 'passed',
    tests_total: 0,
    tests_passed: 0,
    tests_failed: 0,
    tests_skipped: 0,
    coverage_percent: 0,
    duration_ms: undefined,
    error_log: '',
  });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: TestResultListParams) => {
    setLoading(true);
    try {
      const res = await list_test_results(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (_) {}
  };
  useEffect(() => {
    loadData(filters);
    loadComponents();
  }, [filters.component_id, filters.status, filters.page]);
  const openCreate = () => {
    setForm({ component_id: components[0]?.id || '', test_suite_name: '', status: 'passed', tests_total: 0, tests_passed: 0, tests_failed: 0, tests_skipped: 0, coverage_percent: 0, duration_ms: undefined, error_log: '' });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form, duration_ms: form.duration_ms || null, error_log: form.error_log || null };
      const created = await create_test_result(payload);
      setItems(prev => [created, ...prev]);
      setTotal(t => t + 1);
      setToast('Test result recorded');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: TestResultResponse) => {
    if (!window.confirm(`Delete test result "${item.test_suite_name}"?`)) return;
    try {
      await delete_test_result(item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setTotal(t => t - 1);
      setToast('Test result deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TestResultResponse>[] = [
    { key: 'test_suite_name', header: 'Test Suite' },
    { key: 'component_name', header: 'Component' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusPillClass(String(v))}`}>{String(v)}</span> },
    { key: 'tests_passed', header: 'Passed/Total', render: (_, row) => `${row.tests_passed}/${row.tests_total}` },
    { key: 'coverage_percent', header: 'Coverage', render: v => `${Number(v).toFixed(1)}%` },
    { key: 'meets_threshold', header: 'Threshold', render: v => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'run_date', header: 'Run Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" title="View" onClick={() => setDetailModal(row)}>👁</button>
        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row)}>🗑</button>
      </div>
    )},
  ];
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => setModalOpen(false)}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Record Test Result</h3>
          <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label required">Component</label>
            <select className="form-select" value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })}>
              <option value="">Select component</option>
              {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label required">Test Suite Name</label>
            <input className="form-input" value={form.test_suite_name} onChange={e => setForm({ ...form, test_suite_name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label required">Status</label>
            <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as TestResultCreate['status'] })}>
              {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label required">Tests Total</label>
            <input className="form-input" type="number" min="0" value={form.tests_total} onChange={e => setForm({ ...form, tests_total: Number(e.target.value) })} />
          </div>
          <div className="form-group">
            <label className="form-label required">Tests Passed</label>
            <input className="form-input" type="number" min="0" value={form.tests_passed} onChange={e => setForm({ ...form, tests_passed: Number(e.target.value) })} />
          </div>
          <div className="form-group">
            <label className="form-label">Tests Failed</label>
            <input className="form-input" type="number" min="0" value={form.tests_failed || 0} onChange={e => setForm({ ...form, tests_failed: Number(e.target.value) })} />
          </div>
          <div className="form-group">
            <label className="form-label">Tests Skipped</label>
            <input className="form-input" type="number" min="0" value={form.tests_skipped || 0} onChange={e => setForm({ ...form, tests_skipped: Number(e.target.value) })} />
          </div>
          <div className="form-group">
            <label className="form-label required">Coverage %</label>
            <input className="form-input" type="number" min="0" max="100" step="0.1" value={form.coverage_percent} onChange={e => setForm({ ...form, coverage_percent: Number(e.target.value) })} />
          </div>
          <div className="form-group">
            <label className="form-label">Duration (ms)</label>
            <input className="form-input" type="number" min="0" value={form.duration_ms ?? ''} onChange={e => setForm({ ...form, duration_ms: e.target.value ? Number(e.target.value) : undefined })} />
          </div>
          <div className="form-group">
            <label className="form-label">Error Log</label>
            <textarea className="form-textarea" value={form.error_log || ''} onChange={e => setForm({ ...form, error_log: e.target.value })} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.component_id || !form.test_suite_name}>
            {saving ? 'Saving...' : 'Record'}
          </button>
        </div>
      </div>
    </div>
  );
  const renderDetailModal = () => {
    if (!detailModal) return null;
    return (
      <div className="modal-overlay" onClick={() => setDetailModal(null)}>
        <div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h3 className="modal-title">{detailModal.test_suite_name}</h3>
            <button className="modal-close" onClick={() => setDetailModal(null)}>&times;</button>
          </div>
          <div className="modal-body">
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Component</div><div className="detail-value">{detailModal.component_name}</div></div>
              <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass(detailModal.status)}`}>{detailModal.status}</span></div></div>
              <div className="detail-item"><div className="detail-label">Tests Total</div><div className="detail-value">{detailModal.tests_total}</div></div>
              <div className="detail-item"><div className="detail-label">Tests Passed</div><div className="detail-value">{detailModal.tests_passed}</div></div>
              <div className="detail-item"><div className="detail-label">Tests Failed</div><div className="detail-value">{detailModal.tests_failed}</div></div>
              <div className="detail-item"><div className="detail-label">Tests Skipped</div><div className="detail-value">{detailModal.tests_skipped}</div></div>
              <div className="detail-item"><div className="detail-label">Coverage</div><div className="detail-value">{detailModal.coverage_percent.toFixed(1)}%</div></div>
              <div className="detail-item"><div className="detail-label">Meets Threshold</div><div className="detail-value">{detailModal.meets_threshold ? <span className="check-icon">✓ Yes</span> : <span className="x-icon">✗ No</span>}</div></div>
              <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{detailModal.duration_ms ? `${detailModal.duration_ms}ms` : '—'}</div></div>
              <div className="detail-item"><div className="detail-label">Run Date</div><div className="detail-value">{new Date(detailModal.run_date).toLocaleString()}</div></div>
            </div>
            {detailModal.error_log && (
              <div className="form-group" style={{ marginTop: '16px' }}>
                <label className="form-label">Error Log</label>
                <pre style={{ background: 'var(--gray-100)', padding: '12px', borderRadius: 'var(--radius)', fontSize: '12px', overflow: 'auto', maxHeight: '200px' }}>{detailModal.error_log}</pre>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={() => setDetailModal(null)}>Close</button>
          </div>
        </div>
      </div>
    );
  };
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Test Results ({total})</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Result</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.component_id || ''} onChange={e => setFilters({ ...filters, component_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as TestResultListParams['status'] || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading"><div className="spinner"></div>Loading...</div>
          ) : error ? (
            <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
          ) : (
            <DataTable<TestResultResponse> data={items} columns={columns} keyField="id" />
          )}
        </div>
      </div>
      {!loading && total > (filters.page_size || 20) && (
        <div className="pagination">
          <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <span>Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
          <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {modalOpen && renderModal()}
      {renderDetailModal()}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}