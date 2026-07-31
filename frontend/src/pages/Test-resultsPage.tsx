import { useState, useEffect } from 'react';
import { list_test_results, list_components, create_test_result, delete_test_result } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TestResultResponse, TestResultCreate, TestResultListParams, ComponentResponse, TestType } from '../types';
import { TEST_TYPE_OPTIONS } from '../types';

export default function TestResultsPage() {
  const [results, setResults] = useState<TestResultResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TestResultCreate>({
    component_id: '',
    test_type: 'unit',
    total_tests: 0,
    passed_tests: 0,
    coverage_percent: undefined,
    run_date: new Date().toISOString().slice(0, 16),
    notes: ''
  });
  const [saving, setSaving] = useState(false);

  const loadData = async (params: TestResultListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_test_results(params);
      setResults(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadComponents = async () => {
      try {
        const data = await list_components({ page_size: 100 });
        setComponents(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadComponents();
  }, []);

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
    setForm({
      component_id: components[0]?.id || '',
      test_type: 'unit',
      total_tests: 0,
      passed_tests: 0,
      coverage_percent: undefined,
      run_date: new Date().toISOString().slice(0, 16),
      notes: ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, run_date: form.run_date ? new Date(form.run_date).toISOString() : undefined };
      const created = await create_test_result(payload);
      setResults(prev => [created, ...prev]);
      setTotal(prev => prev + 1);
      setModalOpen(false);
      setToast('Test result created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this test result?')) return;
    try {
      await delete_test_result(id);
      setResults(prev => prev.filter(r => r.id !== id));
      setTotal(prev => prev - 1);
      setToast('Test result deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<TestResultResponse>[] = [
    { key: 'component_name', header: 'Component', render: (val) => String(val ?? '-') },
    {
      key: 'test_type',
      header: 'Type',
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>
    },
    {
      key: 'passed_tests',
      header: 'Passed/Total',
      render: (_, row) => `${row.passed_tests}/${row.total_tests}`
    },
    {
      key: 'coverage_percent',
      header: 'Coverage',
      render: (val) => val !== undefined && val !== null ? `${Number(val).toFixed(1)}%` : '-'
    },
    {
      key: 'passed',
      header: 'Passed',
      render: (val) => (
        <span className={`pass-indicator ${val ? 'pass-true' : 'pass-false'}`}>
          {val ? '✓' : '✗'}
        </span>
      )
    },
    {
      key: 'run_date',
      header: 'Run Date',
      render: (val) => val ? new Date(String(val)).toLocaleDateString() : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Test Result</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="filter-select" value={filters.component_id || ''} onChange={e => setFilters({ ...filters, component_id: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Test Type</label>
          <select className="filter-select" value={filters.test_type || ''} onChange={e => setFilters({ ...filters, test_type: (e.target.value as TestType) || undefined, page: 1 })}>
            <option value="">All</option>
            {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Passed</label>
          <select className="filter-select" value={filters.passed === undefined ? '' : String(filters.passed)} onChange={e => setFilters({ ...filters, passed: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}>
            <option value="">All</option>
            <option value="true">Passed</option>
            <option value="false">Failed</option>
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : <DataTable data={results} columns={columns} keyField="id" />}
      {!loading && total > (filters.page_size || 20) && (
        <div className="pagination">
          <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
          <button className="pagination-btn" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Test Result</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })} required>
                  <option value="">Select component</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={form.test_type} onChange={e => setForm({ ...form, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Total Tests</label>
                <input className="form-input" type="number" min={0} value={form.total_tests} onChange={e => setForm({ ...form, total_tests: Number(e.target.value) })} required />
              </div>
              <div className="form-group">
                <label className="form-label required">Passed Tests</label>
                <input className="form-input" type="number" min={0} value={form.passed_tests} onChange={e => setForm({ ...form, passed_tests: Number(e.target.value) })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage %</label>
                <input className="form-input" type="number" min={0} max={100} step={0.1} value={form.coverage_percent ?? ''} onChange={e => setForm({ ...form, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Run Date</label>
                <input className="form-input" type="datetime-local" value={form.run_date} onChange={e => setForm({ ...form, run_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={500} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}