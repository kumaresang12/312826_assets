import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_selenium_tests, create_selenium_test, update_selenium_test, delete_selenium_test, list_playwright_tests, list_page_objects } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { SeleniumTestResponse, SeleniumTestCreate, SeleniumTestUpdate, SeleniumTestListParams, Category, SeleniumTestStatus, WaitStrategy, PlaywrightTestResponse, PageObjectResponse } from '../types';
import { CATEGORY_OPTIONS, SELENIUM_TEST_STATUS_OPTIONS, WAIT_STRATEGY_OPTIONS } from '../types';

const statusPillClass: Record<SeleniumTestStatus, string> = { draft: 'pill-gray', implemented: 'pill-blue', passing: 'pill-green', failing: 'pill-red', validated: 'pill-emerald' };

export default function SeleniumTestsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<SeleniumTestResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SeleniumTestListParams>({ search: '', page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<SeleniumTestResponse | null>(null);
  const [form, setForm] = useState<SeleniumTestCreate>({ name: '', category: 'authentication', class_name: '', playwright_test_id: '' });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [playwrightTests, setPlaywrightTests] = useState<PlaywrightTestResponse[]>([]);
  const [pageObjects, setPageObjects] = useState<PageObjectResponse[]>([]);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const load = async (p: SeleniumTestListParams) => {
    setLoading(true);
    try { const res = await list_selenium_tests(p); setData(res.items); setTotal(res.total); setPage(res.page); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };

  const loadRelated = async () => {
    try {
      const [pw, po] = await Promise.all([list_playwright_tests({ page_size: 100 }), list_page_objects({ page_size: 100 })]);
      setPlaywrightTests(pw.items);
      setPageObjects(po.items);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { load(filters); loadRelated(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openCreate = () => { setEditItem(null); setForm({ name: '', category: 'authentication', class_name: '', playwright_test_id: '', wait_strategy: 'explicit', retry_enabled: true, page_objects_used: [] }); setModalOpen(true); };
  const openEdit = (item: SeleniumTestResponse) => { setEditItem(item); setForm({ name: item.name, description: item.description || '', category: item.category, class_name: item.class_name, method_name: item.method_name || '', package_path: item.package_path || '', source_code: item.source_code || '', playwright_test_id: item.playwright_test_id, page_objects_used: item.page_objects_used, wait_strategy: item.wait_strategy, retry_enabled: item.retry_enabled }); setModalOpen(true); };
  const handleSubmit = async () => {
    try {
      if (editItem) await update_selenium_test(editItem.id, form as SeleniumTestUpdate);
      else await create_selenium_test(form);
      setModalOpen(false); load(filters); setToast({ msg: editItem ? 'Test updated' : 'Test created', type: 'success' });
    } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test?')) return;
    try { await delete_selenium_test(id); load(filters); setToast({ msg: 'Test deleted', type: 'success' }); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const handleStatusChange = async (id: string, status: SeleniumTestStatus) => {
    try { await update_selenium_test(id, { status }); load(filters); setStatusDropdown(null); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const togglePageObject = (poId: string) => {
    const current = form.page_objects_used || [];
    if (current.includes(poId)) setForm({ ...form, page_objects_used: current.filter(x => x !== poId) });
    else setForm({ ...form, page_objects_used: [...current, poId] });
  };

  const columns: Column<SeleniumTestResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category', render: v => <span className="pill pill-blue">{String(v).replace('_', ' ')}</span> },
    { key: 'playwright_test_name', header: 'Source Test' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="inline-dropdown">
        <span className={`pill ${statusPillClass[v as SeleniumTestStatus]}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>{String(v)}</span>
        {statusDropdown === row.id && (
          <div className="inline-dropdown-menu" onClick={e => e.stopPropagation()}>
            {SELENIUM_TEST_STATUS_OPTIONS.map(s => <button key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s}</button>)}
          </div>
        )}
      </div>
    )},
    { key: 'wait_strategy', header: 'Wait', render: v => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'execution_time_ms', header: 'Exec Time', render: v => v ? `${v}ms` : '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/selenium-tests/${row.id}`)}>View</button>
        <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Selenium Tests</h1><p className="page-subtitle">Manage migrated Selenium tests</p></div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Selenium Test</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select className="filter-select" value={filters.category || ''} onChange={e => setFilters({ ...filters, category: e.target.value as Category || undefined, page: 1 })}>
          <option value="">All Categories</option>
          {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as SeleniumTestStatus || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {SELENIUM_TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No Selenium tests found" />
      {total > 0 && (
        <div className="pagination">
          <span className="pagination-info">Showing {data.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={page * 20 >= total} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit Test' : 'Add Selenium Test'}</h3><button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name<span className="required">*</span></label><input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Category<span className="required">*</span></label><select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as Category })}>{CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Playwright Test<span className="required">*</span></label><select className="form-select" value={form.playwright_test_id} onChange={e => setForm({ ...form, playwright_test_id: e.target.value })}><option value="">Select...</option>{playwrightTests.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Class Name<span className="required">*</span></label><input className="form-input" value={form.class_name} onChange={e => setForm({ ...form, class_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Method Name</label><input className="form-input" value={form.method_name || ''} onChange={e => setForm({ ...form, method_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Package Path</label><input className="form-input" value={form.package_path || ''} onChange={e => setForm({ ...form, package_path: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Wait Strategy</label><select className="form-select" value={form.wait_strategy || 'explicit'} onChange={e => setForm({ ...form, wait_strategy: e.target.value as WaitStrategy })}>{WAIT_STRATEGY_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}</select></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.retry_enabled ?? true} onChange={e => setForm({ ...form, retry_enabled: e.target.checked })} />Retry Enabled</label></div>
              <div className="form-group"><label className="form-label">Page Objects Used</label>
                <div style={{ maxHeight: 150, overflow: 'auto', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: 8 }}>
                  {pageObjects.map(po => (
                    <label key={po.id} className="form-checkbox" style={{ marginBottom: 4 }}>
                      <input type="checkbox" checked={form.page_objects_used?.includes(po.id) || false} onChange={() => togglePageObject(po.id)} />{po.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group"><label className="form-label">Source Code</label><textarea className="form-textarea code" value={form.source_code || ''} onChange={e => setForm({ ...form, source_code: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}