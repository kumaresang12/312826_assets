import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_issues, list_modules, create_issue, update_issue, delete_issue } from '../api-client';
import { ISSUE_PRIORITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';
import type { IssueResponse, IssueListParams, IssueCreate, IssueUpdate, ModuleResponse, IssuePriority, IssueStatus } from '../types';
const priorityPillClass = (p: IssuePriority) => {
  const map: Record<IssuePriority, string> = { p0: 'pill-red', p1: 'pill-orange', p2: 'pill-yellow', p3: 'pill-gray' };
  return map[p] || 'pill-gray';
};
const statusPillClass = (s: IssueStatus) => {
  const map: Record<IssueStatus, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
  return map[s] || 'pill-gray';
};
export default function IssuesPage() {
  const [items, setItems] = useState<IssueResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IssueListParams>({ page: 1, page_size: 20, sort_by: 'created_at', order: 'desc' });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<IssueResponse | null>(null);
  const [form, setForm] = useState<IssueCreate>({ title: '', priority: 'p2' });
  const [editForm, setEditForm] = useState<IssueUpdate>({});
  const [saving, setSaving] = useState(false);
  const loadData = async (params: IssueListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [res, mods] = await Promise.all([list_issues(params), list_modules({ page_size: 100 })]);
      setItems(res.items);
      setTotal(res.total);
      setModules(mods.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => setFilters(f => ({ ...f, search: searchInput || undefined, page: 1 })), 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [searchInput]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSort = (key: string) => {
    setFilters(f => ({ ...f, sort_by: key as IssueListParams['sort_by'], order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc' }));
  };
  const openCreate = () => { setEditItem(null); setForm({ title: '', priority: 'p2' }); setShowModal(true); };
  const openEdit = (item: IssueResponse) => {
    setEditItem(item);
    setEditForm({ title: item.title, description: item.description, module_id: item.module_id, priority: item.priority, status: item.status, assigned_to: item.assigned_to, resolution_notes: item.resolution_notes });
    setShowModal(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editItem) {
        await update_issue(editItem.id, editForm);
        setToast('Issue updated');
      } else {
        await create_issue(form);
        setToast('Issue created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this issue?')) return;
    try { await delete_issue(id); setToast('Issue deleted'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: '#' },
    { key: 'title', header: 'Title', sortable: true },
    { key: 'module_name', header: 'Module', render: v => v || '-' },
    { key: 'priority', header: 'Priority', sortable: true, render: v => <span className={`pill ${priorityPillClass(v as IssuePriority)}`}>{String(v).toUpperCase()}</span> },
    { key: 'status', header: 'Status', sortable: true, render: v => <span className={`pill ${statusPillClass(v as IssueStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'assigned_to', header: 'Assigned', render: v => v || '-' },
    { key: 'created_at', header: 'Created', sortable: true, render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Issues</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Issue</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search issues..." value={searchInput} onChange={e => setSearchInput(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="select" value={filters.module_id || ''} onChange={e => setFilters(f => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Modules</option>
            {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as IssuePriority || undefined, page: 1 }))}>
            <option value="">All</option>
            {ISSUE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as IssueStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>{error}</p></div> : items.length === 0 ? (
        <div className="empty-state"><div className="empty-state-icon">🐛</div><div className="empty-state-title">No issues found</div><button className="btn btn-primary" onClick={openCreate}>Add Issue</button></div>
      ) : (
        <>
          <DataTable data={items} columns={columns} sortBy={filters.sort_by} order={filters.order} onSort={handleSort} actions={row => (
            <>
              <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {items.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Issue' : 'Create Issue'}</h2><button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              {editItem ? (
                <>
                  <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label">Module</label><select className="form-select" value={editForm.module_id || ''} onChange={e => setEditForm(f => ({ ...f, module_id: e.target.value || undefined }))}><option value="">None</option>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Priority <span className="required">*</span></label><select className="form-select" value={editForm.priority} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as IssuePriority }))}>{ISSUE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Status <span className="required">*</span></label><select className="form-select" value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as IssueStatus }))}>{ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={e => setEditForm(f => ({ ...f, resolution_notes: e.target.value }))} /></div>
                </>
              ) : (
                <>
                  <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label">Module</label><select className="form-select" value={form.module_id || ''} onChange={e => setForm(f => ({ ...f, module_id: e.target.value || undefined }))}><option value="">None</option>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Priority <span className="required">*</span></label><select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as IssuePriority }))}>{ISSUE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={form.assigned_to || ''} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))} /></div>
                </>
              )}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}