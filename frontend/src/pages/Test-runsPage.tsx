import { useState, useEffect } from 'react';
import { list_test_runs, list_modules, create_test_run, update_test_run, delete_test_run } from '../api-client';
import type { TestRunResponse, TestRunCreate, TestRunUpdate, TestRunListParams, ModuleResponse } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatRelative(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
export default function TestRunsPage() {
  const [runs, setRuns] = useState<TestRunResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TestRunListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRun, setEditingRun] = useState<TestRunResponse | null>(null);
  const [createForm, setCreateForm] = useState<TestRunCreate>({ module_id: '', test_type: 'unit' });
  const [editForm, setEditForm] = useState<TestRunUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadModules();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadModules = async () => {
    try {
      const res = await list_modules({ page_size: 100 });
      setModules(res.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_test_runs(filters);
      setRuns(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleCreate = async () => {
    try {
      await create_test_run(createForm);
      setShowCreateModal(false);
      setCreateForm({ module_id: '', test_type: 'unit' });
      setToast('Test run created');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editingRun) return;
    try {
      await update_test_run(editingRun.id, editForm);
      setShowEditModal(false);
      setEditingRun(null);
      setToast('Test run updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (run: TestRunResponse) => {
    if (!window.confirm('Delete this test run?')) return;
    try {
      await delete_test_run(run.id);
      setToast('Test run deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (run: TestRunResponse) => {
    setEditingRun(run);
    setEditForm({
      result: run.result,
      total_tests: run.total_tests,
      passed_tests: run.passed_tests,
      failed_tests: run.failed_tests,
      coverage_percentage: run.coverage_percentage,
      p95_latency_ms: run.p95_latency_ms,
      error_rate: run.error_rate,
      notes: run.notes
    });
    setShowEditModal(true);
  };
  const columns: Column<TestRunResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'test_type', header: 'Type', render: (v) => String(v) },
    { key: 'result', header: 'Result', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'coverage_percentage', header: 'Coverage', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'passed_tests', header: 'Passed/Total', render: (_, row) => `${row.passed_tests}/${row.total_tests}` },
    { key: 'executed_at', header: 'Executed', render: (v) => <span title={String(v)}>{formatRelative(String(v))}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Runs ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Test Run</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.module_id || ''} onChange={e => setFilters(f => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Modules</option>
            {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <select className="filter-select" value={filters.test_type || ''} onChange={e => setFilters(f => ({ ...f, test_type: e.target.value as TestRunListParams['test_type'] || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="filter-select" value={filters.result || ''} onChange={e => setFilters(f => ({ ...f, result: e.target.value as TestRunListParams['result'] || undefined, page: 1 }))}>
            <option value="">All Results</option>
            {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <DataTable data={runs} columns={columns} loading={loading} onEdit={openEdit} onDelete={handleDelete} />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Test Run</h2><button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Module</label><select className="form-select" value={createForm.module_id} onChange={e => setCreateForm(f => ({ ...f, module_id: e.target.value }))}><option value="">Select module...</option>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Test Type</label><select className="form-select" value={createForm.test_type} onChange={e => setCreateForm(f => ({ ...f, test_type: e.target.value as TestRunCreate['test_type'] }))}>{TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Total Tests</label><input type="number" min="0" className="form-input" value={createForm.total_tests ?? ''} onChange={e => setCreateForm(f => ({ ...f, total_tests: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Passed Tests</label><input type="number" min="0" className="form-input" value={createForm.passed_tests ?? ''} onChange={e => setCreateForm(f => ({ ...f, passed_tests: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Failed Tests</label><input type="number" min="0" className="form-input" value={createForm.failed_tests ?? ''} onChange={e => setCreateForm(f => ({ ...f, failed_tests: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Coverage (%)</label><input type="number" min="0" max="100" className="form-input" value={createForm.coverage_percentage ?? ''} onChange={e => setCreateForm(f => ({ ...f, coverage_percentage: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">P95 Latency (ms)</label><input type="number" min="0" className="form-input" value={createForm.p95_latency_ms ?? ''} onChange={e => setCreateForm(f => ({ ...f, p95_latency_ms: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Error Rate (%)</label><input type="number" min="0" max="100" className="form-input" value={createForm.error_rate ?? ''} onChange={e => setCreateForm(f => ({ ...f, error_rate: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {showEditModal && editingRun && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Test Run</h2><button className="btn btn-icon" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Result</label><select className="form-select" value={editForm.result || ''} onChange={e => setEditForm(f => ({ ...f, result: e.target.value as TestRunUpdate['result'] }))}>{TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Total Tests</label><input type="number" min="0" className="form-input" value={editForm.total_tests ?? ''} onChange={e => setEditForm(f => ({ ...f, total_tests: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Passed Tests</label><input type="number" min="0" className="form-input" value={editForm.passed_tests ?? ''} onChange={e => setEditForm(f => ({ ...f, passed_tests: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Failed Tests</label><input type="number" min="0" className="form-input" value={editForm.failed_tests ?? ''} onChange={e => setEditForm(f => ({ ...f, failed_tests: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Coverage (%)</label><input type="number" min="0" max="100" className="form-input" value={editForm.coverage_percentage ?? ''} onChange={e => setEditForm(f => ({ ...f, coverage_percentage: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">P95 Latency (ms)</label><input type="number" min="0" className="form-input" value={editForm.p95_latency_ms ?? ''} onChange={e => setEditForm(f => ({ ...f, p95_latency_ms: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Error Rate (%)</label><input type="number" min="0" max="100" className="form-input" value={editForm.error_rate ?? ''} onChange={e => setEditForm(f => ({ ...f, error_rate: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}