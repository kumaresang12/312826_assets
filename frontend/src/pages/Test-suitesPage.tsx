import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { list_test_suites, create_test_suite, update_test_suite, delete_test_suite, run_test_suite, get_test_suite, list_test_runs, list_waves } from '../api-client';
import type { TestSuiteResponse, TestSuiteCreateRequest, TestSuiteListParams, TestRunResponse, WaveResponse } from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestSuitesPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [items, setItems] = useState<TestSuiteResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TestSuiteListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestSuiteResponse | null>(null);
  const [detailItem, setDetailItem] = useState<TestSuiteResponse | null>(null);
  const [detailRuns, setDetailRuns] = useState<TestRunResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [form, setForm] = useState<TestSuiteCreateRequest>({ name: '', type: 'unit' });
  const loadData = async () => {
    setLoading(true);
    try {
      const [suites, w] = await Promise.all([list_test_suites(filters), list_waves()]);
      setItems(suites.items);
      setWaves(w.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadDetail = async (suiteId: string) => {
    try {
      const [suite, runs] = await Promise.all([get_test_suite(suiteId), list_test_runs({ test_suite_id: suiteId })]);
      setDetailItem(suite);
      setDetailRuns(runs.items);
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (id) loadDetail(id); else setDetailItem(null); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_test_suite(form);
      setShowModal(false);
      setForm({ name: '', type: 'unit' });
      loadData();
      setToast('Test suite created');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_test_suite(editItem.id, { name: form.name, description: form.description, type: form.type, test_count: form.test_count });
      setEditItem(null);
      setShowModal(false);
      loadData();
      if (id) loadDetail(id);
      setToast('Test suite updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (item: TestSuiteResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try { await delete_test_suite(item.id); loadData(); setToast('Test suite deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const handleRun = async (item: TestSuiteResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setRunning(item.id);
    try {
      await run_test_suite(item.id);
      setToast('Test run started');
      loadData();
      if (id) loadDetail(id);
    } catch (e) { setToast((e as Error).message); }
    finally { setRunning(null); }
  };
  const openEdit = (item: TestSuiteResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ name: item.name, type: item.type, description: item.description || '', wave_id: item.wave_id || undefined, test_count: item.test_count });
    setShowModal(true);
  };
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', running: 'pill-blue', passed: 'pill-green', failed: 'pill-red' };
    return <span className={`pill ${colors[s]}`}>{s}</span>;
  };
  const getTypePill = (t: string) => {
    const colors: Record<string, string> = { unit: 'pill-blue', integration: 'pill-green', e2e: 'pill-orange', performance: 'pill-yellow', security: 'pill-red' };
    return <span className={`pill ${colors[t]}`}>{t}</span>;
  };
  const columns: Column<TestSuiteResponse>[] = [
    { key: 'name', header: 'Name', render: v => <strong>{String(v)}</strong> },
    { key: 'type', header: 'Type', render: v => getTypePill(String(v)) },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'test_count', header: 'Tests', render: v => String(v) },
    { key: 'pass_count', header: 'Passed', render: v => <span style={{ color: 'var(--accent-green)' }}>{String(v)}</span> },
    { key: 'fail_count', header: 'Failed', render: v => <span style={{ color: Number(v) > 0 ? 'var(--accent-red)' : 'inherit' }}>{String(v)}</span> },
    { key: 'pass_rate', header: 'Pass Rate', render: v => `${Number(v).toFixed(1)}%` },
    { key: 'last_run_at', header: 'Last Run', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-primary btn-sm" onClick={e => handleRun(row, e)} disabled={running === row.id}>{running === row.id ? '⏳' : '▶️ Run'}</button>
        <button className="btn btn-ghost btn-sm" onClick={e => openEdit(row, e)}>✏️</button>
        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{editItem ? 'Edit Test Suite' : 'Create Test Suite'}</h3>
          <button className="modal-close" onClick={() => { setShowModal(false); setEditItem(null); }}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Name <span className="required">*</span></label>
            <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Type <span className="required">*</span></label>
              <select className="select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as typeof form.type })}>
                {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Wave</label>
              <select className="select" value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || undefined })}>
                <option value="">No wave</option>
                {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Test Count</label>
            <input type="number" className="input" value={form.test_count || ''} onChange={e => setForm({ ...form, test_count: e.target.value ? Number(e.target.value) : undefined })} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="input textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button>
          <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
        </div>
      </div>
    </div>
  );
  if (detailItem) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/testing')}>← Back</button>
            <h1 className="page-title">{detailItem.name}</h1>
            {getTypePill(detailItem.type)}
            {getStatusPill(detailItem.status)}
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-primary" onClick={async () => { setRunning(detailItem.id); try { await run_test_suite(detailItem.id); setToast('Test run started'); loadDetail(detailItem.id); } catch (e) { setToast((e as Error).message); } finally { setRunning(null); } }} disabled={running === detailItem.id}>{running === detailItem.id ? 'Running...' : '▶️ Run Tests'}</button>
            <button className="btn btn-secondary" onClick={() => { setEditItem(detailItem); setForm({ name: detailItem.name, type: detailItem.type, description: detailItem.description || '', wave_id: detailItem.wave_id || undefined, test_count: detailItem.test_count }); setShowModal(true); }}>Edit</button>
          </div>
        </div>
        <div className="detail-grid" style={{ marginBottom: '24px' }}>
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{detailItem.wave_name || 'None'}</div></div>
          <div className="detail-item"><div className="detail-label">Test Count</div><div className="detail-value">{detailItem.test_count}</div></div>
          <div className="detail-item"><div className="detail-label">Pass Rate</div><div className="detail-value" style={{ color: detailItem.pass_rate >= 95 ? 'var(--accent-green)' : detailItem.pass_rate >= 80 ? 'var(--accent-yellow)' : 'var(--accent-red)' }}>{detailItem.pass_rate.toFixed(1)}%</div></div>
          <div className="detail-item"><div className="detail-label">Passed / Failed</div><div className="detail-value"><span style={{ color: 'var(--accent-green)' }}>{detailItem.pass_count}</span> / <span style={{ color: 'var(--accent-red)' }}>{detailItem.fail_count}</span></div></div>
          <div className="detail-item"><div className="detail-label">Last Run</div><div className="detail-value">{detailItem.last_run_at ? new Date(detailItem.last_run_at).toLocaleString() : 'Never'}</div></div>
        </div>
        {detailItem.description && <div className="card" style={{ marginBottom: '24px' }}><div className="card-body"><strong>Description:</strong> {detailItem.description}</div></div>}
        <div className="card">
          <div className="card-header"><h3 className="card-title">Run History ({detailRuns.length})</h3></div>
          <div className="card-body">
            {detailRuns.length === 0 ? <div className="empty-state"><div className="empty-state-text">No test runs yet</div></div> : (
              <div className="table-container">
                <table>
                  <thead><tr><th>Status</th><th>Started</th><th>Duration</th><th>Tests</th><th>Passed</th><th>Failed</th><th>Pass Rate</th></tr></thead>
                  <tbody>
                    {detailRuns.map(run => (
                      <tr key={run.id}>
                        <td>{getStatusPill(run.status)}</td>
                        <td>{new Date(run.started_at).toLocaleString()}</td>
                        <td>{run.duration_seconds ? `${run.duration_seconds.toFixed(1)}s` : '-'}</td>
                        <td>{run.tests_run}</td>
                        <td style={{ color: 'var(--accent-green)' }}>{run.tests_passed}</td>
                        <td style={{ color: run.tests_failed > 0 ? 'var(--accent-red)' : 'inherit' }}>{run.tests_failed}</td>
                        <td>{run.pass_rate.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        {showModal && renderModal()}
        {toast && <div className="toast success">{toast}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Suites</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', type: 'unit' }); setShowModal(true); }}>+ Add Test Suite</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id || ''} onChange={e => setFilters({ ...filters, wave_id: e.target.value || undefined })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="select" value={filters.type || ''} onChange={e => setFilters({ ...filters, type: e.target.value as TestSuiteListParams['type'] || undefined })}>
            <option value="">All Types</option>
            {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as TestSuiteListParams['status'] || undefined })}>
            <option value="">All Statuses</option>
            {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} onRowClick={row => navigate(`/testing/${row.id}`)} loading={loading} emptyMessage="No test suites found" />
      </div>
      {showModal && renderModal()}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}