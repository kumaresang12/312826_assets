import { useState, useEffect } from 'react';
import { list_test_results, list_migrations, create_test_result, update_test_result, delete_test_result } from '../api-client';
import type { TestResultResponse, TestResultListParams, TestResultCreate, TestResultUpdate, MigrationResponse } from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(d: string) {
  const date = new Date(d);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return hours < 1 ? 'Just now' : `${hours}h ago`;
  return date.toLocaleDateString();
}
function getCoverageClass(v: number | null) {
  if (v === null) return '';
  if (v < 70) return 'coverage-red';
  if (v < 85) return 'coverage-yellow';
  return 'coverage-green';
}
export default function TestResultsPage() {
  const [results, setResults] = useState<TestResultResponse[]>([]);
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TestResultListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<TestResultCreate>({ migration_id: '', test_type: 'unit', status: 'pending', tests_passed: 0, tests_failed: 0, tests_total: 0 });
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<TestResultUpdate>({});
  const [editId, setEditId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { loadMigrations(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_test_results(filters);
      setResults(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadMigrations = async () => {
    try {
      const res = await list_migrations({ page_size: 100 });
      setMigrations(res.items);
    } catch (e) { console.error(e); }
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_test_result(createForm);
      setCreateModal(false);
      setCreateForm({ migration_id: '', test_type: 'unit', status: 'pending', tests_passed: 0, tests_failed: 0, tests_total: 0 });
      setToast('Test result created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleEdit = (row: TestResultResponse) => {
    setEditId(row.id);
    setEditForm({
      status: row.status,
      tests_passed: row.tests_passed,
      tests_failed: row.tests_failed,
      tests_total: row.tests_total,
      coverage_percentage: row.coverage_percentage ?? undefined,
      execution_time_seconds: row.execution_time_seconds ?? undefined,
      notes: row.notes ?? undefined,
    });
    setEditModal(true);
  };
  const submitEdit = async () => {
    if (!editId) return;
    setSubmitting(true);
    try {
      await update_test_result(editId, editForm);
      setEditModal(false);
      setToast('Test result updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (row: TestResultResponse) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(row.id);
      setToast('Test result deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const getMigrationName = (id: string) => migrations.find(m => m.id === id)?.application_name || id.slice(0, 8);
  const columns: Column<TestResultResponse>[] = [
    { key: 'migration_id', header: 'Migration', render: v => getMigrationName(String(v)) },
    { key: 'test_type', header: 'Type', render: v => <span className="pill pill-gray">{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: v => {
      const map: Record<string, string> = { passed: 'pill-green', failed: 'pill-red', running: 'pill-blue', pending: 'pill-gray' };
      return <span className={`pill ${map[String(v)] || 'pill-gray'}`}>{String(v)}</span>;
    }},
    { key: 'tests_passed', header: 'Passed' },
    { key: 'tests_failed', header: 'Failed' },
    { key: 'tests_total', header: 'Total' },
    { key: 'coverage_percentage', header: 'Coverage', render: v => v !== null ? <span className={getCoverageClass(v as number)}>{v}%</span> : '-' },
    { key: 'execution_time_seconds', header: 'Duration', render: v => v !== null ? `${v}s` : '-' },
    { key: 'executed_at', header: 'Executed', render: v => formatDate(String(v)) },
  ];
  return (
    <div>
      <div className="page-header">
        <h2>Test Results</h2>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ New Test Result</button>
      </div>
      <div className="card">
        <div className="filters">
          <select value={filters.migration_id || ''} onChange={e => setFilters({ ...filters, migration_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Migrations</option>
            {migrations.map(m => <option key={m.id} value={m.id}>{m.application_name}</option>)}
          </select>
          <select value={filters.test_type || ''} onChange={e => setFilters({ ...filters, test_type: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Types</option>
            {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <DataTable data={results} columns={columns} loading={loading} onEdit={handleEdit} onDelete={handleDelete} />
        {totalPages > 1 && (
          <div className="pagination">
            <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = i + 1;
              return <button key={p} className={filters.page === p ? 'active' : ''} onClick={() => setFilters({ ...filters, page: p })}>{p}</button>;
            })}
            {totalPages > 5 && <span>...</span>}
            <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        )}
      </div>
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>New Test Result</h3><button className="icon-btn" onClick={() => setCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Migration</label><select value={createForm.migration_id} onChange={e => setCreateForm({...createForm, migration_id: e.target.value})}><option value="">Select migration...</option>{migrations.map(m => <option key={m.id} value={m.id}>{m.application_name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="required">Test Type</label><select value={createForm.test_type} onChange={e => setCreateForm({...createForm, test_type: e.target.value as any})}>{TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="required">Status</label><select value={createForm.status} onChange={e => setCreateForm({...createForm, status: e.target.value as any})}>{TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Tests Passed</label><input type="number" min="0" value={createForm.tests_passed || 0} onChange={e => setCreateForm({...createForm, tests_passed: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Tests Failed</label><input type="number" min="0" value={createForm.tests_failed || 0} onChange={e => setCreateForm({...createForm, tests_failed: Number(e.target.value)})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Tests Total</label><input type="number" min="0" value={createForm.tests_total || 0} onChange={e => setCreateForm({...createForm, tests_total: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Coverage %</label><input type="number" min="0" max="100" value={createForm.coverage_percentage || ''} onChange={e => setCreateForm({...createForm, coverage_percentage: Number(e.target.value)})} /></div>
              </div>
              <div className="form-group"><label>Execution Time (s)</label><input type="number" min="0" value={createForm.execution_time_seconds || ''} onChange={e => setCreateForm({...createForm, execution_time_seconds: Number(e.target.value)})} /></div>
              <div className="form-group"><label>Notes</label><textarea value={createForm.notes || ''} onChange={e => setCreateForm({...createForm, notes: e.target.value})} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.migration_id}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Test Result</h3><button className="icon-btn" onClick={() => setEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Status</label><select value={editForm.status || ''} onChange={e => setEditForm({...editForm, status: e.target.value as any})}>{TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label>Tests Passed</label><input type="number" min="0" value={editForm.tests_passed || 0} onChange={e => setEditForm({...editForm, tests_passed: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Tests Failed</label><input type="number" min="0" value={editForm.tests_failed || 0} onChange={e => setEditForm({...editForm, tests_failed: Number(e.target.value)})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Tests Total</label><input type="number" min="0" value={editForm.tests_total || 0} onChange={e => setEditForm({...editForm, tests_total: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Coverage %</label><input type="number" min="0" max="100" value={editForm.coverage_percentage || ''} onChange={e => setEditForm({...editForm, coverage_percentage: Number(e.target.value)})} /></div>
              </div>
              <div className="form-group"><label>Execution Time (s)</label><input type="number" min="0" value={editForm.execution_time_seconds || ''} onChange={e => setEditForm({...editForm, execution_time_seconds: Number(e.target.value)})} /></div>
              <div className="form-group"><label>Notes</label><textarea value={editForm.notes || ''} onChange={e => setEditForm({...editForm, notes: e.target.value})} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={submitEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}