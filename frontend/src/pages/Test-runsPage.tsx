import { useState, useEffect, useCallback } from 'react';
import { list_test_runs, create_test_run, update_test_run, delete_test_run, list_applications } from '../api-client';
import type { TestRunResponse, TestRunCreate, TestRunUpdate, TestRunListParams, TestType, TestStatus, ApplicationResponse } from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestRunsPage() {
  const [items, setItems] = useState<TestRunResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestRunListParams>({ page: 1, page_size: 20 });
  const [sortKey, setSortKey] = useState<keyof TestRunResponse>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestRunResponse | null>(null);
  const [form, setForm] = useState<TestRunCreate>({ application_id: '', test_type: 'unit' });
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  useEffect(() => { list_applications({ page_size: 100 }).then(d => setApplications(d.items)).catch(() => {}); }, []);
  const loadData = useCallback(async (params: TestRunListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_test_runs({ ...params, sort_by: sortKey as TestRunListParams['sort_by'], order: sortOrder });
      setItems(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [sortKey, sortOrder]);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }
  }, [toast]);
  const handleSort = (key: keyof TestRunResponse) => {
    if (sortKey === key) setSortOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortOrder('asc'); }
  };
  const openCreate = () => { setEditItem(null); setForm({ application_id: applications[0]?.id || '', test_type: 'unit' }); setShowModal(true); };
  const openEdit = (item: TestRunResponse) => {
    setEditItem(item);
    setForm({ application_id: item.application_id, test_type: item.test_type, status: item.status, tests_total: item.tests_total, tests_passed: item.tests_passed, tests_failed: item.tests_failed, coverage_percent: item.coverage_percent, execution_time_seconds: item.execution_time_seconds, notes: item.notes });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_test_run(editItem.id, form as TestRunUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Test run updated');
      } else {
        const created = await create_test_run(form);
        setItems([created, ...items]);
        setToast('Test run created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: TestRunResponse) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await delete_test_run(item.id);
      setItems(items.filter(i => i.id !== item.id));
      setToast('Test run deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: TestRunResponse, newStatus: TestStatus) => {
    try {
      const updated = await update_test_run(item.id, { status: newStatus });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      setStatusDropdown(null);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const statusColors: Record<string, string> = { pending: 'gray', running: 'blue', passed: 'green', failed: 'red' };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const columns: Column<TestRunResponse>[] = [
    { key: 'application_name', header: 'Application' },
    { key: 'test_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div style={{ position: 'relative' }}>
        <span className={`pill pill-${statusColors[row.status]}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>{row.status}</span>
        {statusDropdown === row.id && (
          <div className="dropdown" onClick={e => e.stopPropagation()}>
            {TEST_STATUS_OPTIONS.map(s => <div key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>{s}</div>)}
          </div>
        )}
      </div>
    )},
    { key: 'tests_passed', header: 'Tests', render: (_, row) => `${row.tests_passed}/${row.tests_total}` },
    { key: 'coverage_percent', header: 'Coverage', render: v => v !== null ? `${v}%` : '-' },
    { key: 'execution_time_seconds', header: 'Duration', render: v => v !== null ? `${v}s` : '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', sortable: false, render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )}
  ];
  function Modal() {
    return (
      <div className="modal-overlay" onClick={() => setShowModal(false)}>
        <div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <span className="modal-title">{editItem ? 'Edit Test Run' : 'Add Test Run'}</span>
            <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
          </div>
          <div className="modal-body">
            {!editItem && <div className="form-group"><label className="form-label required">Application</label><select className="form-select" value={form.application_id} onChange={e => setForm({ ...form, application_id: e.target.value })}><option value="">Select...</option>{applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>}
            {!editItem && <div className="form-group"><label className="form-label required">Test Type</label><select className="form-select" value={form.test_type} onChange={e => setForm({ ...form, test_type: e.target.value as TestType })}>{TEST_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>}
            {editItem && <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as TestStatus })}>{TEST_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>}
            <div className="form-group"><label className="form-label">Tests Total</label><input className="form-input" type="number" min={0} value={form.tests_total ?? 0} onChange={e => setForm({ ...form, tests_total: Number(e.target.value) })} /></div>
            <div className="form-group"><label className="form-label">Tests Passed</label><input className="form-input" type="number" min={0} value={form.tests_passed ?? 0} onChange={e => setForm({ ...form, tests_passed: Number(e.target.value) })} /></div>
            <div className="form-group"><label className="form-label">Tests Failed</label><input className="form-input" type="number" min={0} value={form.tests_failed ?? 0} onChange={e => setForm({ ...form, tests_failed: Number(e.target.value) })} /></div>
            <div className="form-group"><label className="form-label">Coverage %</label><input className="form-input" type="number" min={0} max={100} step={0.1} value={form.coverage_percent ?? ''} onChange={e => setForm({ ...form, coverage_percent: e.target.value ? Number(e.target.value) : null })} /></div>
            <div className="form-group"><label className="form-label">Execution Time (s)</label><input className="form-input" type="number" min={0} value={form.execution_time_seconds ?? ''} onChange={e => setForm({ ...form, execution_time_seconds: e.target.value ? Number(e.target.value) : null })} /></div>
            <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} /></div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || (!editItem && !form.application_id)}>{submitting ? 'Saving...' : 'Save'}</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Runs</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Run</button>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Application</label><select className="filter-select" value={filters.application_id || ''} onChange={e => setFilters({ ...filters, application_id: e.target.value || undefined, page: 1 })}><option value="">All</option>{applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Test Type</label><select className="filter-select" value={filters.test_type || ''} onChange={e => setFilters({ ...filters, test_type: e.target.value as TestType || undefined, page: 1 })}><option value="">All</option>{TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as TestStatus || undefined, page: 1 })}><option value="">All</option>{TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : items.length === 0 ? (
            <div className="empty-state"><p>No test runs found.</p><button className="btn btn-primary" onClick={openCreate}>Add Test Run</button></div>
          ) : (
            <DataTable<TestRunResponse> data={items} columns={columns} onSort={handleSort} sortKey={sortKey} sortOrder={sortOrder} />
          )}
        </div>
      </div>
      {total > (filters.page_size || 20) && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1rem' }}>
          <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
          <span style={{ padding: '0.5rem' }}>Page {filters.page || 1} of {Math.ceil(total / (filters.page_size || 20))}</span>
          <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {showModal && <Modal />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}