import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_playwright_tests, create_playwright_test, update_playwright_test, delete_playwright_test, import_playwright_tests_batch } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { PlaywrightTestResponse, PlaywrightTestCreate, PlaywrightTestUpdate, PlaywrightTestListParams, MigrationStatus, Category, Priority, EstimatedComplexity } from '../types';
import { CATEGORY_OPTIONS, PRIORITY_OPTIONS, MIGRATION_STATUS_OPTIONS, ESTIMATED_COMPLEXITY_OPTIONS } from '../types';

const statusPillClass: Record<MigrationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', validated: 'pill-green' };

export default function PlaywrightTestsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<PlaywrightTestResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PlaywrightTestListParams>({
    category: (searchParams.get('category') as Category) || undefined,
    migration_status: (searchParams.get('migration_status') as MigrationStatus) || undefined,
    search: '', page: 1, page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<PlaywrightTestResponse | null>(null);
  const [form, setForm] = useState<PlaywrightTestCreate>({ name: '', category: 'authentication', source_file_path: '', source_code: '', priority: 'medium', estimated_complexity: 'moderate', tags: [] });
  const [importJson, setImportJson] = useState('');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState('');

  const load = async (p: PlaywrightTestListParams) => {
    setLoading(true);
    try {
      const res = await list_playwright_tests(p);
      setData(res.items); setTotal(res.total); setPage(res.page);
    } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openCreate = () => { setEditItem(null); setForm({ name: '', category: 'authentication', source_file_path: '', source_code: '', priority: 'medium', estimated_complexity: 'moderate', tags: [] }); setTagInput(''); setModalOpen(true); };
  const openEdit = (item: PlaywrightTestResponse) => { setEditItem(item); setForm({ name: item.name, description: item.description || '', category: item.category, priority: item.priority, source_file_path: item.source_file_path, source_code: item.source_code, assertions_count: item.assertions_count, has_async_await: item.has_async_await, estimated_complexity: item.estimated_complexity, tags: item.tags }); setTagInput(''); setModalOpen(true); };
  const handleSubmit = async () => {
    try {
      if (editItem) await update_playwright_test(editItem.id, form as PlaywrightTestUpdate);
      else await create_playwright_test(form);
      setModalOpen(false); load(filters); setToast({ msg: editItem ? 'Test updated' : 'Test created', type: 'success' });
    } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test?')) return;
    try { await delete_playwright_test(id); load(filters); setToast({ msg: 'Test deleted', type: 'success' }); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const handleImport = async () => {
    try {
      const tests = JSON.parse(importJson);
      const res = await import_playwright_tests_batch(tests);
      setImportModalOpen(false); setImportJson(''); load(filters);
      setToast({ msg: `Imported ${res.imported_count}, failed ${res.failed_count}`, type: res.failed_count > 0 ? 'error' : 'success' });
    } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const handleStatusChange = async (id: string, status: MigrationStatus) => {
    try { await update_playwright_test(id, { migration_status: status }); load(filters); setStatusDropdown(null); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const addTag = () => { if (tagInput.trim() && !form.tags?.includes(tagInput.trim())) { setForm({ ...form, tags: [...(form.tags || []), tagInput.trim()] }); setTagInput(''); } };
  const removeTag = (t: string) => setForm({ ...form, tags: form.tags?.filter(x => x !== t) });

  const columns: Column<PlaywrightTestResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category', render: v => <span className="pill pill-blue">{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${v === 'high' ? 'pill-red' : v === 'medium' ? 'pill-orange' : 'pill-yellow'}`}>{String(v)}</span> },
    { key: 'migration_status', header: 'Status', render: (v, row) => (
      <div className="inline-dropdown">
        <span className={`pill ${statusPillClass[v as MigrationStatus]}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>{String(v).replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="inline-dropdown-menu" onClick={e => e.stopPropagation()}>
            {MIGRATION_STATUS_OPTIONS.map(s => <button key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace('_', ' ')}</button>)}
          </div>
        )}
      </div>
    )},
    { key: 'assertions_count', header: 'Assertions' },
    { key: 'estimated_complexity', header: 'Complexity', render: v => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/playwright-tests/${row.id}`)}>View</button>
        <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Playwright Tests</h1><p className="page-subtitle">Manage source tests for migration</p></div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => setImportModalOpen(true)}>📥 Import Tests</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Test</button>
        </div>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search tests..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select className="filter-select" value={filters.category || ''} onChange={e => setFilters({ ...filters, category: e.target.value as Category || undefined, page: 1 })}>
          <option value="">All Categories</option>
          {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: e.target.value as Priority || undefined, page: 1 })}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.migration_status || ''} onChange={e => setFilters({ ...filters, migration_status: e.target.value as MigrationStatus || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No Playwright tests found" />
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
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit Test' : 'Add Test'}</h3><button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name<span className="required">*</span></label><input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Category<span className="required">*</span></label><select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as Category })}>{CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={form.priority || 'medium'} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Source File Path<span className="required">*</span></label><input className="form-input" value={form.source_file_path} onChange={e => setForm({ ...form, source_file_path: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Source Code<span className="required">*</span></label><textarea className="form-textarea code" value={form.source_code} onChange={e => setForm({ ...form, source_code: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Assertions Count</label><input className="form-input" type="number" value={form.assertions_count || 0} onChange={e => setForm({ ...form, assertions_count: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Complexity</label><select className="form-select" value={form.estimated_complexity || 'moderate'} onChange={e => setForm({ ...form, estimated_complexity: e.target.value as EstimatedComplexity })}>{ESTIMATED_COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.has_async_await ?? true} onChange={e => setForm({ ...form, has_async_await: e.target.checked })} />Has async/await</label></div>
              <div className="form-group"><label className="form-label">Tags</label>
                <div className="multi-input-container">{form.tags?.map(t => <span key={t} className="multi-input-tag">{t}<button onClick={() => removeTag(t)}>×</button></span>)}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><input className="form-input" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())} placeholder="Add tag..." /><button className="btn btn-sm btn-secondary" type="button" onClick={addTag}>Add</button></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {importModalOpen && (
        <div className="modal-overlay" onClick={() => setImportModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Import Tests</h3><button className="btn-icon" onClick={() => setImportModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Tests JSON Array<span className="required">*</span></label><textarea className="form-textarea code" value={importJson} onChange={e => setImportJson(e.target.value)} placeholder='[{"name": "...", "category": "...", ...}]' style={{ minHeight: 200 }} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setImportModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleImport}>Import</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}