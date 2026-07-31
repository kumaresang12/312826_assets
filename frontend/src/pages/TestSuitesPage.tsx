import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_test_suites, create_test_suite, update_test_suite, delete_test_suite, list_components } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { TestSuite, TestSuiteCreate, TestSuiteUpdate, TestSuiteListParams, TestType, TestStatus, Component } from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';

const statusPillClass = (s: TestStatus) => ({ pending: 'pill-gray', passing: 'pill-green', failing: 'pill-red', skipped: 'pill-amber' }[s]);
const typeBadgeClass = (t: TestType) => ({ unit: 'badge-blue', integration: 'badge-purple', e2e: 'badge-indigo' }[t]);
const coverageClass = (p: number) => p < 50 ? 'coverage-red' : p < 80 ? 'coverage-amber' : 'coverage-green';

export default function TestSuitesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<TestSuite[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TestSuite | null>(null);
  const [filters, setFilters] = useState<TestSuiteListParams>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<TestSuiteCreate>({ name: '', type: 'unit', file_path: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await list_test_suites({ ...filters, page: p, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { loadData(1); }, [filters]);
  useEffect(() => { loadComponents(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: val || undefined })), 300);
    setDebounce(t);
  };

  const handleFilterChange = (key: keyof TestSuiteListParams, val: string) => {
    setFilters((f) => ({ ...f, [key]: val || undefined }));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', type: 'unit', file_path: '', test_count: 0, coverage_percent: 0 });
    setModalOpen(true);
  };

  const openEdit = (item: TestSuite) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description || '', type: item.type, status: item.status, component_id: item.component_id || undefined, test_count: item.test_count, passed_count: item.passed_count, failed_count: item.failed_count, coverage_percent: item.coverage_percent, file_path: item.file_path });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_test_suite(editItem.id, form as TestSuiteUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Test suite updated');
      } else {
        await create_test_suite(form);
        await loadData(1);
        setToast('Test suite created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test suite?')) return;
    try {
      await delete_test_suite(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setToast('Test suite deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<TestSuite>[] = [
    { key: 'name', header: 'Name' },
    { key: 'type', header: 'Type', render: (v) => <span className={`badge ${typeBadgeClass(v as TestType)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as TestStatus)}`}>{String(v)}</span> },
    { key: 'component_name', header: 'Component', render: (v) => String(v || '-') },
    { key: 'test_count', header: 'Tests', render: (v) => String(v) },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => {
      const p = Number(v);
      return <><div className="coverage-bar"><div className={`coverage-fill ${coverageClass(p)}`} style={{ width: `${p}%` }} /></div>{p.toFixed(1)}%</>;
    }},
    { key: 'last_run_at', header: 'Last Run', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div style={{ display: 'flex', gap: '0.25rem' }} onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Suites</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Suite</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.type || ''} onChange={(e) => handleFilterChange('type', e.target.value)}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {TEST_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable<TestSuite> data={items} columns={columns} keyField="id" onRowClick={(row) => navigate(`/test-suites/${row.id}`)} />
            {totalPages > 1 && (
              <div className="pagination">
                <button disabled={page <= 1} onClick={() => loadData(page - 1)}>Prev</button>
                <span>Page {page} of {totalPages} ({total} total)</span>
                <button disabled={page >= totalPages} onClick={() => loadData(page + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Test Suite' : 'Create Test Suite'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label required">Type</label>
                    <select className="form-select" required value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as TestType })}>
                      {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  {editItem && (
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select className="form-select" value={form.status || 'pending'} onChange={(e) => setForm({ ...form, status: e.target.value as TestStatus })}>
                        {TEST_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || undefined })}>
                    <option value="">No component</option>
                    {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">File Path</label>
                  <input className="form-input" required value={form.file_path} onChange={(e) => setForm({ ...form, file_path: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Test Count</label>
                    <input className="form-input" type="number" min="0" value={form.test_count ?? 0} onChange={(e) => setForm({ ...form, test_count: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Coverage %</label>
                    <input className="form-input" type="number" min="0" max="100" step="0.1" value={form.coverage_percent ?? 0} onChange={(e) => setForm({ ...form, coverage_percent: Number(e.target.value) })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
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