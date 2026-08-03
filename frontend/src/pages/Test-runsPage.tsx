import { useState, useEffect } from 'react';
import { list_test_runs, list_components, create_test_run, update_test_run, delete_test_run } from '../api-client';
import type { TestRun, TestRunCreate, TestRunUpdate, TestRunListParams, Component } from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: string) => {
  switch (s) {
    case 'pending': return 'pill pill-gray';
    case 'running': return 'pill pill-blue';
    case 'passed': return 'pill pill-green';
    case 'failed': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
};
export default function TestRunsPage() {
  const [items, setItems] = useState<TestRun[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestRunListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestRun | null>(null);
  const [form, setForm] = useState<TestRunCreate>({
    component_id: '',
    test_type: 'unit',
    status: 'pending',
    run_date: new Date().toISOString().slice(0, 16),
  });
  const [saving, setSaving] = useState(false);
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
    setError(null);
    try {
      const res = await list_test_runs(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ component_id: '', test_type: 'unit', status: 'pending', run_date: new Date().toISOString().slice(0, 16) });
    setShowModal(true);
  };
  const openEditModal = (item: TestRun) => {
    setEditItem(item);
    setForm({
      component_id: item.component_id,
      test_type: item.test_type,
      status: item.status,
      total_tests: item.total_tests,
      passed_tests: item.passed_tests,
      failed_tests: item.failed_tests,
      coverage_percent: item.coverage_percent ?? undefined,
      duration_seconds: item.duration_seconds ?? undefined,
      run_date: item.run_date.slice(0, 16),
      error_log: item.error_log || undefined,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: TestRunUpdate = {
          status: form.status,
          total_tests: form.total_tests,
          passed_tests: form.passed_tests,
          failed_tests: form.failed_tests,
          coverage_percent: form.coverage_percent,
          duration_seconds: form.duration_seconds,
          error_log: form.error_log,
        };
        const updated = await update_test_run(editItem.id, updateData);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Test run updated');
      } else {
        const created = await create_test_run({ ...form, run_date: new Date(form.run_date).toISOString() });
        setItems((prev) => [created, ...prev]);
        setTotal((t) => t + 1);
        setToast('Test run created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test run?')) return;
    try {
      await delete_test_run(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setTotal((t) => t - 1);
      setToast('Test run deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TestRun>[] = [
    { key: 'component_name', header: 'Component', render: (v) => v || '-' },
    { key: 'test_type', header: 'Type', render: (v) => <span className="pill pill-gray">{v}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={statusPillClass(v as string)}>{v}</span> },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed' },
    { key: 'failed_tests', header: 'Failed' },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'run_date', header: 'Run Date', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Runs</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Test Run</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="filter-select" value={filters.component_id || ''} onChange={(e) => setFilters((f) => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as TestRunListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {TEST_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Test Type</label>
          <select className="filter-select" value={filters.test_type || ''} onChange={(e) => setFilters((f) => ({ ...f, test_type: e.target.value as TestRunListParams['test_type'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)', marginBottom: '16px' }}>Error: {error}</div>}
      <div className="table-container">
        {loading ? (
          <div className="loading">Loading test runs...</div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              keyExtractor={(row) => row.id}
              actions={(row) => (
                <>
                  <button className="btn-icon" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
                  <button className="btn-icon" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
                </>
              )}
            />
            {items.length > 0 && (
              <div className="pagination">
                <div className="pagination-info">Showing {items.length} of {total} test runs</div>
                <div className="pagination-controls">
                  <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                  <span style={{ padding: '0 12px', lineHeight: '32px' }}>Page {filters.page} of {totalPages}</span>
                  <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Test Run' : 'Add Test Run'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editItem && (
                  <div className="form-group">
                    <label className="form-label">Component <span className="required">*</span></label>
                    <select className="form-select" required value={form.component_id} onChange={(e) => setForm((f) => ({ ...f, component_id: e.target.value }))}>
                      <option value="">Select component</option>
                      {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Test Type <span className="required">*</span></label>
                    <select className="form-select" required value={form.test_type} onChange={(e) => setForm((f) => ({ ...f, test_type: e.target.value as TestRunCreate['test_type'] }))}>
                      {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-select" required value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TestRunCreate['status'] }))}>
                      {TEST_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Total Tests</label>
                    <input type="number" className="form-input" min="0" value={form.total_tests || ''} onChange={(e) => setForm((f) => ({ ...f, total_tests: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Passed Tests</label>
                    <input type="number" className="form-input" min="0" value={form.passed_tests || ''} onChange={(e) => setForm((f) => ({ ...f, passed_tests: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Failed Tests</label>
                    <input type="number" className="form-input" min="0" value={form.failed_tests || ''} onChange={(e) => setForm((f) => ({ ...f, failed_tests: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Coverage %</label>
                    <input type="number" className="form-input" min="0" max="100" step="0.1" value={form.coverage_percent || ''} onChange={(e) => setForm((f) => ({ ...f, coverage_percent: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Duration (seconds)</label>
                    <input type="number" className="form-input" min="0" value={form.duration_seconds || ''} onChange={(e) => setForm((f) => ({ ...f, duration_seconds: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Run Date <span className="required">*</span></label>
                    <input type="datetime-local" className="form-input" required value={form.run_date} onChange={(e) => setForm((f) => ({ ...f, run_date: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Error Log</label>
                  <textarea className="form-textarea" value={form.error_log || ''} onChange={(e) => setForm((f) => ({ ...f, error_log: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : (editItem ? 'Update' : 'Create')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}