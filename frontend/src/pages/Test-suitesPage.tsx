import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_test_suites, create_test_suite, update_test_suite, delete_test_suite, run_test_suite, get_components } from '../api-client';
import type { TestSuiteResponse, TestSuiteCreateRequest, ComponentResponse } from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';

const statusColors: Record<string, string> = { pending: 'badge-gray', running: 'badge-blue', passed: 'badge-green', failed: 'badge-red' };

function TestSuitesPage() {
  const [data, setData] = useState<TestSuiteResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TestSuiteResponse | null>(null);
  const [form, setForm] = useState<TestSuiteCreateRequest>({ name: '', angular_component_id: '', react_component_id: '', test_type: 'functional' });
  const [running, setRunning] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const [suitesRes, compsRes] = await Promise.all([
        get_test_suites({ search: search || undefined, status: statusFilter || undefined, page }),
        get_components()
      ]);
      setData(suitesRes.items);
      setTotalPages(suitesRes.total_pages);
      setComponents(compsRes.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search, statusFilter, page]);

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_test_suite(editItem.id, form);
        setData(data.map(d => d.id === updated.id ? updated : d));
        setToast('Test suite updated');
      } else {
        const created = await create_test_suite(form);
        setData([...data, created]);
        setToast('Test suite created');
      }
      setModalOpen(false);
      setEditItem(null);
      setForm({ name: '', angular_component_id: '', react_component_id: '', test_type: 'functional' });
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (item: TestSuiteResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_test_suite(item.id);
      setData(data.filter(d => d.id !== item.id));
      setToast('Test suite deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleRun = async (item: TestSuiteResponse) => {
    setRunning(item.id);
    try {
      await run_test_suite(item.id);
      setToast('Test started');
      load();
    } catch (e) { setToast((e as Error).message); }
    finally { setRunning(null); }
  };

  const openEdit = (item: TestSuiteResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, angular_component_id: item.angular_component_id, react_component_id: item.react_component_id, test_type: item.test_type });
    setModalOpen(true);
  };

  const angularComps = components.filter(c => c.framework === 'angular');
  const reactComps = components.filter(c => c.framework === 'react');

  const columns: Column<TestSuiteResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'test_type', header: 'Type', render: (v) => <span className="badge badge-purple">{v as string}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`badge ${statusColors[v as string]}`}>{v as string}</span> },
    { key: 'pass_rate', header: 'Pass Rate', render: (v) => <><div className="progress-bar" style={{ width: 60 }}><div className="progress-bar-fill green" style={{ width: `${v}%` }} /></div><span style={{ marginLeft: 8 }}>{v}%</span></> },
    { key: 'total_runs', header: 'Total Runs' },
    { key: 'last_run_at', header: 'Last Run', render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' },
  ];

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Test Suites</h1><p className="page-subtitle">Parallel testing for Angular/React parity</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', angular_component_id: '', react_component_id: '', test_type: 'functional' }); setModalOpen(true); }}>+ Add Test Suite</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group input-search">
          <span className="input-search-icon">🔍</span>
          <input className="input" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={data} columns={columns} actions={(row) => (
        <>
          <button className="btn btn-sm btn-secondary" onClick={() => handleRun(row)} disabled={running === row.id}>
            {running === row.id ? '⏳' : '▶️'} Run
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
        </>
      )} />
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Test Suite' : 'Create Test Suite'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name<span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Angular Component<span className="required">*</span></label>
                  <select className="form-input" value={form.angular_component_id} onChange={e => setForm({ ...form, angular_component_id: e.target.value })}>
                    <option value="">Select...</option>
                    {angularComps.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">React Component<span className="required">*</span></label>
                  <select className="form-input" value={form.react_component_id} onChange={e => setForm({ ...form, react_component_id: e.target.value })}>
                    <option value="">Select...</option>
                    {reactComps.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Test Type<span className="required">*</span></label>
                <select className="form-input" value={form.test_type} onChange={e => setForm({ ...form, test_type: e.target.value as typeof form.test_type })}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}

export default TestSuitesPage;