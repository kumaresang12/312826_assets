import { useState, useEffect } from 'react';
import { list_test_suites, list_components, create_test_suite, update_test_suite, delete_test_suite } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TestSuiteResponse, TestSuiteCreate, TestSuiteUpdate, TestSuiteListParams, TestType, ComponentResponse } from '../types';
import { TEST_TYPE_OPTIONS } from '../types';

function getTypePill(type: TestType) {
  const map: Record<string, string> = { unit: 'pill-blue', integration: 'pill-purple', e2e: 'pill-green' };
  return map[type] || 'pill-gray';
}

function getCoveragePill(pct: number) {
  if (pct >= 80) return 'pill-green';
  if (pct >= 50) return 'pill-yellow';
  return 'pill-red';
}

export default function TestSuitesPage() {
  const [items, setItems] = useState<TestSuiteResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TestSuiteResponse | null>(null);
  const [filters, setFilters] = useState<TestSuiteListParams>({ page: 1, page_size: 20 });
  const [form, setForm] = useState<TestSuiteCreate>({ name: '', component_id: '', test_type: 'unit', test_count: 0, passing_count: 0, coverage_percent: 0, notes: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = async (params: TestSuiteListParams) => {
    setLoading(true);
    try {
      const [res, comps] = await Promise.all([list_test_suites(params), list_components({ page_size: 100 })]);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setComponents(comps.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_test_suite(form);
      setToast('Test suite created');
      setModalOpen(false);
      setForm({ name: '', component_id: '', test_type: 'unit', test_count: 0, passing_count: 0, coverage_percent: 0, notes: '' });
      loadData(filters);
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      const updateData: TestSuiteUpdate = { name: form.name, test_type: form.test_type, test_count: form.test_count, passing_count: form.passing_count, coverage_percent: form.coverage_percent, notes: form.notes };
      await update_test_suite(editItem.id, updateData);
      setToast('Test suite updated');
      setEditItem(null);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test suite?')) return;
    try { await delete_test_suite(id); setToast('Test suite deleted'); loadData(filters); } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (item: TestSuiteResponse) => {
    setForm({ name: item.name, component_id: item.component_id, test_type: item.test_type, test_count: item.test_count, passing_count: item.passing_count, coverage_percent: item.coverage_percent, notes: item.notes || '' });
    setEditItem(item);
  };

  const columns: Column<TestSuiteResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_name', header: 'Component' },
    { key: 'test_type', header: 'Type', render: (v) => <span className={`pill ${getTypePill(v as TestType)}`}>{String(v)}</span> },
    { key: 'test_count', header: 'Tests' },
    { key: 'passing_count', header: 'Passing', render: (v, row) => <span>{String(v)}/{row.test_count}</span> },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => <span className={`pill ${getCoveragePill(v as number)}`}>{Number(v).toFixed(1)}%</span> },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn icon-btn-danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Suites ({total})</h1>
        <button className="btn btn-primary" onClick={() => { setForm({ name: '', component_id: components[0]?.id || '', test_type: 'unit', test_count: 0, passing_count: 0, coverage_percent: 0, notes: '' }); setModalOpen(true); }}>+ Add Test Suite</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.component_id || ''} onChange={(e) => setFilters((f) => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Components</option>
          {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.test_type || ''} onChange={(e) => setFilters((f) => ({ ...f, test_type: (e.target.value as TestType) || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">{error}</div> : items.length === 0 ? (
          <div className="empty-state"><p className="empty-state-title">No test suites found</p><button className="btn btn-primary" onClick={() => setModalOpen(true)}>Add your first test suite</button></div>
        ) : (
          <>
            <DataTable data={items} columns={columns} keyField="id" />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {(modalOpen || editItem) && (
        <div className="modal-overlay" onClick={() => { setModalOpen(false); setEditItem(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">{editItem ? 'Edit Test Suite' : 'New Test Suite'}</span><button className="modal-close" onClick={() => { setModalOpen(false); setEditItem(null); }}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              {!editItem && <div className="form-group"><label className="form-label required">Component</label><select className="form-select" value={form.component_id} onChange={(e) => setForm({ ...form, component_id: e.target.value })}>{components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>}
              <div className="form-group"><label className="form-label required">Test Type</label><select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestType })}>{TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Test Count</label><input type="number" min={0} className="form-input" value={form.test_count} onChange={(e) => setForm({ ...form, test_count: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Passing Count</label><input type="number" min={0} className="form-input" value={form.passing_count} onChange={(e) => setForm({ ...form, passing_count: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Coverage %</label><input type="number" min={0} max={100} step={0.1} className="form-input" value={form.coverage_percent} onChange={(e) => setForm({ ...form, coverage_percent: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setModalOpen(false); setEditItem(null); }}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.name || (!editItem && !form.component_id)} onClick={editItem ? handleUpdate : handleCreate}>{saving ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}