import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_test_suites, create_test_suite, update_test_suite, delete_test_suite, run_test_suite, list_subsystems } from '../api-client';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';
import type { TestSuiteResponse, TestSuiteCreate, TestSuiteUpdate, TestSuiteListParams, TestType, TestStatus, SubsystemResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function TestSuitesPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<TestSuiteResponse[]>([]);
  const [subsystems, setSubsystems] = useState<SubsystemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestSuiteListParams>({
    subsystem_id: searchParams.get('subsystem_id') || undefined,
    test_type: (searchParams.get('test_type') as TestType) || undefined,
    status: (searchParams.get('status') as TestStatus) || undefined,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestSuiteResponse | null>(null);
  const [form, setForm] = useState<TestSuiteCreate>({ name: '', subsystem_id: '', test_type: 'unit' });
  const [submitting, setSubmitting] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  useEffect(() => {
    const loadSubsystems = async () => {
      try {
        const res = await list_subsystems({ page_size: 100 });
        setSubsystems(res.items);
      } catch (e) { console.error(e); }
    };
    loadSubsystems();
  }, []);
  const loadData = async (params: TestSuiteListParams) => {
    setLoading(true);
    try {
      const res = await list_test_suites(params);
      setItems(res.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', subsystem_id: subsystems[0]?.id || '', test_type: 'unit' });
    setShowModal(true);
  };
  const openEdit = (item: TestSuiteResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, subsystem_id: item.subsystem_id, test_type: item.test_type, test_file_path: item.test_file_path, expected_coverage_percent: item.expected_coverage_percent });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: TestSuiteUpdate = { name: form.name, description: form.description, test_type: form.test_type, test_file_path: form.test_file_path, expected_coverage_percent: form.expected_coverage_percent };
        const updated = await update_test_suite(editItem.id, updateData);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Test suite updated');
      } else {
        const created = await create_test_suite(form);
        setItems([...items, created]);
        setToast('Test suite created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test suite?')) return;
    try {
      await delete_test_suite(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Test suite deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleRun = async (id: string) => {
    setRunning(id);
    try {
      const updated = await run_test_suite(id);
      setItems(items.map(i => i.id === updated.id ? updated : i));
      setToast('Test suite executed');
    } catch (e) { setToast((e as Error).message); }
    finally { setRunning(null); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<TestSuiteResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'subsystem_name', header: 'Subsystem', render: v => v || '-' },
    { key: 'test_type', header: 'Type', render: v => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'coverage_percent', header: 'Coverage', render: v => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '50px' }}><div className="progress-fill success" style={{ width: `${Number(v) || 0}%` }} /></div>
        <span>{Number(v) || 0}%</span>
      </div>
    )},
    { key: 'tests_passed', header: 'Passed', render: v => <span style={{ color: 'var(--color-success)' }}>{v ?? 0}</span> },
    { key: 'tests_failed', header: 'Failed', render: v => <span style={{ color: 'var(--color-danger)' }}>{v ?? 0}</span> },
    { key: 'last_run_at', header: 'Last Run', render: v => v ? new Date(String(v)).toLocaleString() : 'Never' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-primary" onClick={() => handleRun(row.id)} disabled={running === row.id}>{running === row.id ? 'Running...' : 'Run'}</button>
        <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Suites</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Suite</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <select className="filter-select" value={filters.subsystem_id || ''} onChange={e => setFilters(f => ({ ...f, subsystem_id: e.target.value || undefined }))}>
          <option value="">All Subsystems</option>
          {subsystems.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="filter-select" value={filters.test_type || ''} onChange={e => setFilters(f => ({ ...f, test_type: e.target.value as TestType || undefined }))}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as TestStatus || undefined }))}>
          <option value="">All Statuses</option>
          {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<TestSuiteResponse> data={items} columns={columns} loading={loading} emptyMessage="No test suites found." />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Test Suite' : 'New Test Suite'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Subsystem <span className="required">*</span></label>
                  <select className="form-select" value={form.subsystem_id} onChange={e => setForm(f => ({ ...f, subsystem_id: e.target.value }))}>
                    <option value="">Select...</option>
                    {subsystems.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Test Type <span className="required">*</span></label>
                <select className="form-select" value={form.test_type} onChange={e => setForm(f => ({ ...f, test_type: e.target.value as TestType }))}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test File Path</label>
                <input className="form-input" value={form.test_file_path || ''} onChange={e => setForm(f => ({ ...f, test_file_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Coverage %</label>
                <input className="form-input" type="number" min="0" max="100" value={form.expected_coverage_percent ?? ''} onChange={e => setForm(f => ({ ...f, expected_coverage_percent: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name || (!editItem && !form.subsystem_id)}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}