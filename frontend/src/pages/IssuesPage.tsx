import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_issues, create_issue, update_issue, delete_issue, list_components } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Issue, IssueCreate, IssueUpdate, IssueListParams, Component } from '../types';
import { SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';

const severityPill: Record<string, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
const issueStatusPill: Record<string, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', wont_fix: 'pill-gray' };

export default function IssuesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Issue[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IssueListParams>(() => {
    const initial: IssueListParams = {};
    const qs = searchParams.get('issue_status');
    if (qs) initial.issue_status = qs as IssueListParams['issue_status'];
    const sv = searchParams.get('severity');
    if (sv) initial.severity = sv as IssueListParams['severity'];
    return initial;
  });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editItem, setEditItem] = useState<Issue | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createForm, setCreateForm] = useState<IssueCreate>({ title: '', description: '', severity: 'medium' });
  const [editForm, setEditForm] = useState<IssueUpdate>({});

  const loadData = async (params: IssueListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_issues({ ...params, page, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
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
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { loadComponents(); }, []);
  useEffect(() => { loadData(filters); }, [filters, page]);

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setPage(1);
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_issue(createForm);
      setShowCreate(false);
      setCreateForm({ title: '', description: '', severity: 'medium' });
      setToast('Issue created');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_issue(editItem.id, editForm);
      setShowEdit(false);
      setEditItem(null);
      setToast('Issue updated');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: Issue) => {
    if (!window.confirm(`Delete issue "${item.title}"?`)) return;
    try {
      await delete_issue(item.id);
      setToast('Issue deleted');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEdit = (item: Issue) => {
    setEditItem(item);
    setEditForm({
      component_id: item.component_id, title: item.title, description: item.description,
      severity: item.severity, issue_status: item.issue_status, resolution_notes: item.resolution_notes
    });
    setShowEdit(true);
  };

  const columns: Column<Issue>[] = [
    { key: 'issue_number', header: 'Number' },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component', render: v => v || '-' },
    { key: 'severity', header: 'Severity', render: v => <span className={`pill ${severityPill[v as string]}`}>{v as string}</span> },
    { key: 'issue_status', header: 'Status', render: v => <span className={`pill ${issueStatusPill[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(v as string).toLocaleDateString() }
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Issues</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Issue</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="filter-select" value={filters.severity || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, severity: e.target.value as typeof filters.severity || undefined })); }}>
            <option value="">All</option>
            {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.issue_status || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, issue_status: e.target.value as typeof filters.issue_status || undefined })); }}>
            <option value="">All</option>
            {ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="filter-select" value={filters.component_id || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, component_id: e.target.value || undefined })); }}>
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            onRowClick={row => navigate(`/issues/${row.id}`)}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </>
            )}
          />
          {items.length === 0 && <div className="empty-state"><p>No issues found.</p><button className="btn btn-primary" onClick={() => setShowCreate(true)}>Add Issue</button></div>}
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            </div>
          )}
        </>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Issue</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Component</label><select className="form-select" value={createForm.component_id || ''} onChange={e => setCreateForm(f => ({ ...f, component_id: e.target.value || null }))}><option value="">None</option>{components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Title</label><input className="form-input" required value={createForm.title} onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Description</label><textarea className="form-textarea" required value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" required value={createForm.severity} onChange={e => setCreateForm(f => ({ ...f, severity: e.target.value as typeof createForm.severity }))}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showEdit && editItem && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Issue</h2><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Component</label><select className="form-select" value={editForm.component_id || ''} onChange={e => setEditForm(f => ({ ...f, component_id: e.target.value || null }))}><option value="">None</option>{components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Title</label><input className="form-input" required value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Description</label><textarea className="form-textarea" required value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" required value={editForm.severity || ''} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as typeof editForm.severity }))}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Status</label><select className="form-select" required value={editForm.issue_status || ''} onChange={e => setEditForm(f => ({ ...f, issue_status: e.target.value as typeof editForm.issue_status }))}>{ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={e => setEditForm(f => ({ ...f, resolution_notes: e.target.value || null }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}