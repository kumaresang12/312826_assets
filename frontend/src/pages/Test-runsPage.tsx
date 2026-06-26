import { useState, useEffect } from 'react';
import { list_test_runs, list_components, create_test_run, update_test_run, delete_test_run } from '../api-client';
import type { TestRun, TestRunCreate, TestRunUpdate, TestRunListParams, TestType, TestResult, Component } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const getResultPill = (result: TestResult) => {
  const map: Record<TestResult, string> = { passed: 'pill-green', failed: 'pill-red', running: 'pill-blue' };
  return <span className={`pill ${map[result]}`}>{result}</span>;
};
const getTypePill = (type: TestType) => {
  const map: Record<TestType, string> = { unit: 'pill-purple', integration: 'pill-teal', e2e: 'pill-orange' };
  return <span className={`pill ${map[type]}`}>{type}</span>;
};

export default function TestRunsPage() {
  const [testRuns, setTestRuns] = useState<TestRun[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestRunListParams>({
    component_id: undefined,
    test_type: undefined,
    result: undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TestRun | null>(null);
  const [form, setForm] = useState<TestRunCreate>({
    component_id: '', test_type: 'unit', result: 'passed', tests_total: 0, tests_passed: 0, tests_failed: 0,
    coverage_percentage: 0, duration_seconds: null, executed_at: new Date().toISOString().slice(0, 16), notes: null,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadComponents = async () => {
      try {
        const res = await list_components({ page_size: 100 });
        setComponents(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadComponents();
  }, []);

  const loadData = async (params: TestRunListParams) => {
    setLoading(true);
    try {
      const res = await list_test_runs(params);
      setTestRuns(res.items);
      setTotal(res.total);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const openCreateModal = () => {
    setEditItem(null);
    setForm({
      component_id: components[0]?.id || '', test_type: 'unit', result: 'passed', tests_total: 0, tests_passed: 0, tests_failed: 0,
      coverage_percentage: 0, duration_seconds: null, executed_at: new Date().toISOString().slice(0, 16), notes: null,
    });
    setModalOpen(true);
  };

  const openEditModal = (item: TestRun) => {
    setEditItem(item);
    setForm({
      component_id: item.component_id, test_type: item.test_type, result: item.result, tests_total: item.tests_total,
      tests_passed: item.tests_passed, tests_failed: item.tests_failed, coverage_percentage: item.coverage_percentage,
      duration_seconds: item.duration_seconds, executed_at: item.executed_at.slice(0, 16), notes: item.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const payload = { ...form, executed_at: new Date(form.executed_at).toISOString() };
    try {
      if (editItem) {
        const updateData: TestRunUpdate = {
          test_type: payload.test_type, result: payload.result, tests_total: payload.tests_total,
          tests_passed: payload.tests_passed, tests_failed: payload.tests_failed, coverage_percentage: payload.coverage_percentage,
          duration_seconds: payload.duration_seconds, executed_at: payload.executed_at, notes: payload.notes,
        };
        const updated = await update_test_run(editItem.id, updateData);
        setTestRuns((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        setToast('Test run updated');
      } else {
        const created = await create_test_run(payload);
        setTestRuns((prev) => [created, ...prev]);
        setTotal((t) => t + 1);
        setToast('Test run created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test run?')) return;
    try {
      await delete_test_run(id);
      setTestRuns((prev) => prev.filter((t) => t.id !== id));
      setTotal((t) => t - 1);
      setToast('Test run deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<TestRun>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'test_type', header: 'Type', render: (v) => getTypePill(v as TestType) },
    { key: 'result', header: 'Result', render: (v) => getResultPill(v as TestResult) },
    { key: 'tests_passed', header: 'Tests', render: (_, row) => `${row.tests_passed}/${row.tests_total}` },
    { key: 'coverage_percentage', header: 'Coverage', render: (v) => (
      <div className="coverage-cell">
        <span className="coverage-value">{(v as number).toFixed(0)}%</span>
        <div className="progress-bar" style={{ width: 60 }}><div className="progress-fill" style={{ width: `${v}%` }}></div></div>
      </div>
    )},
    { key: 'executed_at', header: 'Executed', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id' as keyof TestRun, header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>✏️</button>
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Runs</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Test Run</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.component_id || ''} onChange={(e) => setFilters((f) => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Components</option>
          {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.test_type || ''} onChange={(e) => setFilters((f) => ({ ...f, test_type: (e.target.value || undefined) as TestType | undefined, page: 1 }))}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.result || ''} onChange={(e) => setFilters((f) => ({ ...f, result: (e.target.value || undefined) as TestResult | undefined, page: 1 }))}>
          <option value="">All Results</option>
          {TEST_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>
        ) : (
          <>
            <DataTable data={testRuns} columns={columns} keyField="id" />
            {total > 0 && (
              <div className="pagination">
                <div className="pagination-info">Showing {testRuns.length} of {total}</div>
                <div className="pagination-controls">
                  <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                  <button className="btn btn-secondary" disabled={testRuns.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Test Run' : 'Add Test Run'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Component <span className="required">*</span></label>
                <select className="form-select" value={form.component_id} onChange={(e) => setForm({ ...form, component_id: e.target.value })} disabled={!!editItem}>
                  <option value="">Select component</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Test Type <span className="required">*</span></label>
                  <select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestType })}>
                    {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Result <span className="required">*</span></label>
                  <select className="form-select" value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value as TestResult })}>
                    {TEST_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Total Tests <span className="required">*</span></label>
                  <input type="number" className="form-input" min="0" value={form.tests_total} onChange={(e) => setForm({ ...form, tests_total: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Passed <span className="required">*</span></label>
                  <input type="number" className="form-input" min="0" value={form.tests_passed} onChange={(e) => setForm({ ...form, tests_passed: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Failed <span className="required">*</span></label>
                  <input type="number" className="form-input" min="0" value={form.tests_failed} onChange={(e) => setForm({ ...form, tests_failed: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Coverage % <span className="required">*</span></label>
                  <input type="number" className="form-input" min="0" max="100" value={form.coverage_percentage} onChange={(e) => setForm({ ...form, coverage_percentage: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Duration (seconds)</label>
                  <input type="number" className="form-input" min="0" value={form.duration_seconds ?? ''} onChange={(e) => setForm({ ...form, duration_seconds: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Executed At <span className="required">*</span></label>
                  <input type="datetime-local" className="form-input" value={form.executed_at} onChange={(e) => setForm({ ...form, executed_at: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.component_id}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}