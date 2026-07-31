import { useState, useEffect, useCallback } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_test_runs, create_test_run, update_test_run, delete_test_run, list_components } from '../api-client';
import type { TestRun, TestRunCreate, TestRunUpdate, TestRunListParams, TestType, TestResult, Component } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
export default function TestRunsPage() {
  const [testRuns, setTestRuns] = useState<TestRun[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [components, setComponents] = useState<Component[]>([]);
  const [filters, setFilters] = useState<TestRunListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TestRun | null>(null);
  const [form, setForm] = useState<TestRunCreate>({ component_id: '', test_type: 'unit', result: 'passed', run_date: new Date().toISOString().slice(0, 16) });
  const loadData = useCallback(async (params: TestRunListParams) => {
    setLoading(true);
    try {
      const res = await list_test_runs(params);
      setTestRuns(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);
  useEffect(() => {
    loadComponents();
  }, []);
  const handleCreate = async () => {
    try {
      await create_test_run({ ...form, run_date: new Date(form.run_date).toISOString() });
      setModalOpen(false);
      setForm({ component_id: '', test_type: 'unit', result: 'passed', run_date: new Date().toISOString().slice(0, 16) });
      loadData(filters);
      setToast('Test run created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    const updateData: TestRunUpdate = {
      result: form.result,
      coverage_percent: form.coverage_percent,
      tests_passed: form.tests_passed,
      tests_failed: form.tests_failed,
      tests_skipped: form.tests_skipped,
      duration_seconds: form.duration_seconds,
      error_log: form.error_log
    };
    try {
      await update_test_run(editItem.id, updateData);
      setEditItem(null);
      loadData(filters);
      setToast('Test run updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: TestRun) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      await delete_test_run(item.id);
      loadData(filters);
      setToast('Test run deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleResultChange = async (item: TestRun, result: TestResult) => {
    try {
      await update_test_run(item.id, { result });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: TestRun) => {
    setEditItem(item);
    setForm({
      component_id: item.component_id,
      test_type: item.test_type,
      result: item.result,
      coverage_percent: item.coverage_percent ?? undefined,
      tests_passed: item.tests_passed ?? undefined,
      tests_failed: item.tests_failed ?? undefined,
      tests_skipped: item.tests_skipped ?? undefined,
      duration_seconds: item.duration_seconds ?? undefined,
      run_date: item.run_date.slice(0, 16),
      error_log: item.error_log || ''
    });
  };
  const columns: Column<TestRun>[] = [
    { key: 'component_name', header: 'Component', render: (v) => String(v || '-') },
    { key: 'test_type', header: 'Type', render: (v) => String(v) },
    { key: 'result', header: 'Result', render: (_, row) => (
      <div className="inline-dropdown" onClick={e => e.stopPropagation()}>
        <select className={`pill pill-${row.result}`} value={row.result} onChange={e => handleResultChange(row, e.target.value as TestResult)}>
          {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
    )},
    { key: 'coverage_percent', header: 'Coverage', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'tests_passed', header: 'Passed', render: (v) => v !== null ? String(v) : '-' },
    { key: 'tests_failed', header: 'Failed', render: (v) => v !== null ? String(v) : '-' },
    { key: 'duration_seconds', header: 'Duration', render: (v) => v !== null ? `${v}s` : '-' },
    { key: 'run_date', header: 'Run Date', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h2>Test Runs</h2>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Add Test Run</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Component</label>
          <select value={filters.component_id || ''} onChange={e => setFilters({ ...filters, component_id: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Test Type</label>
          <select value={filters.test_type || ''} onChange={e => setFilters({ ...filters, test_type: e.target.value as TestType || undefined, page: 1 })}>
            <option value="">All</option>
            {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Result</label>
          <select value={filters.result || ''} onChange={e => setFilters({ ...filters, result: e.target.value as TestResult || undefined, page: 1 })}>
            <option value="">All</option>
            {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={testRuns} columns={columns} loading={loading} emptyMessage="No test runs found." />
        <div className="pagination">
          <div className="pagination-info">Showing {testRuns.length} of {total}</div>
          <div className="pagination-controls">
            <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
            <button disabled={testRuns.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Add Test Run</h3><button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Component <span className="required">*</span></label><select value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })}><option value="">Select...</option>{components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label>Test Type <span className="required">*</span></label><select value={form.test_type} onChange={e => setForm({ ...form, test_type: e.target.value as TestType })}>{TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label>Result <span className="required">*</span></label><select value={form.result} onChange={e => setForm({ ...form, result: e.target.value as TestResult })}>{TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Run Date <span className="required">*</span></label><input type="datetime-local" value={form.run_date} onChange={e => setForm({ ...form, run_date: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Coverage %</label><input type="number" min="0" max="100" value={form.coverage_percent ?? ''} onChange={e => setForm({ ...form, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>Duration (s)</label><input type="number" min="0" value={form.duration_seconds ?? ''} onChange={e => setForm({ ...form, duration_seconds: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Tests Passed</label><input type="number" min="0" value={form.tests_passed ?? ''} onChange={e => setForm({ ...form, tests_passed: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>Tests Failed</label><input type="number" min="0" value={form.tests_failed ?? ''} onChange={e => setForm({ ...form, tests_failed: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-group"><label>Tests Skipped</label><input type="number" min="0" value={form.tests_skipped ?? ''} onChange={e => setForm({ ...form, tests_skipped: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label>Error Log</label><textarea value={form.error_log || ''} onChange={e => setForm({ ...form, error_log: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Test Run</h3><button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Result <span className="required">*</span></label><select value={form.result} onChange={e => setForm({ ...form, result: e.target.value as TestResult })}>{TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label>Coverage %</label><input type="number" min="0" max="100" value={form.coverage_percent ?? ''} onChange={e => setForm({ ...form, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>Duration (s)</label><input type="number" min="0" value={form.duration_seconds ?? ''} onChange={e => setForm({ ...form, duration_seconds: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Tests Passed</label><input type="number" min="0" value={form.tests_passed ?? ''} onChange={e => setForm({ ...form, tests_passed: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>Tests Failed</label><input type="number" min="0" value={form.tests_failed ?? ''} onChange={e => setForm({ ...form, tests_failed: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-group"><label>Tests Skipped</label><input type="number" min="0" value={form.tests_skipped ?? ''} onChange={e => setForm({ ...form, tests_skipped: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label>Error Log</label><textarea value={form.error_log || ''} onChange={e => setForm({ ...form, error_log: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}