import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_issues, create_issue, update_issue, delete_issue, list_components } from '../api-client';
import type { IssueResponse, IssueCreateRequest, IssueUpdateRequest, IssueListParams, ComponentResponse } from '../types';
import { SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function IssuesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<IssueResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [filters, setFilters] = useState<IssueListParams>({
    search: searchParams.get('search') || '',
    severity: (searchParams.get('severity') as IssueListParams['severity']) || undefined,
    status: (searchParams.get('status') as IssueListParams['status']) || undefined,
    page: 1,
    page_size: 20
  });
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<IssueResponse | null>(null);
  const [createForm, setCreateForm] = useState<IssueCreateRequest>({ title: '', severity: 'p3' });
  const [editForm, setEditForm] = useState<IssueUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [severityDropdown, setSeverityDropdown] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (params: IssueListParams) => {
    setLoading(true);
    try {
      const res = await list_issues(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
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
  useEffect(() => { loadData(filters); loadComponents(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
      setSearchParams(p => { if (value) p.set('search', value); else p.delete('search'); return p; });
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof IssueListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
    setSearchParams(p => { if (value) p.set(key, value); else p.delete(key); return p; });
  };
  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await create_issue(createForm);
      setToast('Issue created');
      setShowCreate(false);
      setCreateForm({ title: '', severity: 'p3' });
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openEdit = (item: IssueResponse) => {
    setEditItem(item);
    setEditForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      component_id: item.component_id || undefined,
      assignee: item.assignee,
      steps_to_reproduce: item.steps_to_reproduce,
      resolution: item.resolution
    });
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    setSaving(true);
    try {
      await update_issue(editItem.id, editForm);
      setToast('Issue updated');
      setEditItem(null);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this issue?')) return;
    try {
      await delete_issue(id);
      setToast('Issue deleted');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const handleSeverityChange = async (item: IssueResponse, severity: IssueUpdateRequest['severity']) => {
    try {
      await update_issue(item.id, { severity });
      setSeverityDropdown(null);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const handleStatusChange = async (item: IssueResponse, status: IssueUpdateRequest['status']) => {
    try {
      await update_issue(item.id, { status });
      setStatusDropdown(null);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const columns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: '#' },
    { key: 'title', header: 'Title' },
    {
      key: 'severity',
      header: 'Severity',
      render: (v, row) => (
        <div className="inline-dropdown">
          <span className={`pill pill-${v}`} onClick={e => { e.stopPropagation(); setSeverityDropdown(severityDropdown === row.id ? null : row.id); }}>
            {String(v).toUpperCase()}
          </span>
          {severityDropdown === row.id && (
            <div className="dropdown-menu">
              {SEVERITY_OPTIONS.map(s => (
                <div key={s} className="dropdown-item" onClick={e => { e.stopPropagation(); handleSeverityChange(row, s); }}>
                  {s.toUpperCase()}
                </div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div className="inline-dropdown">
          <span className={`pill pill-${String(v).replace('_', '-')}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
            {String(v).replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-menu">
              {ISSUE_STATUS_OPTIONS.map(s => (
                <div key={s} className="dropdown-item" onClick={e => { e.stopPropagation(); handleStatusChange(row, s); }}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'component_name', header: 'Component', render: v => v || '-' },
    { key: 'assignee', header: 'Assignee', render: v => v || '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Issues</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Issue</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search issues..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.severity || ''} onChange={e => handleFilterChange('severity', e.target.value)}>
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No issues found</p>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>Add Issue</button>
          </div>
        ) : (
          <>
            <DataTable data={items} columns={columns} keyExtractor={r => r.id} onRowClick={r => navigate(`/issues/${r.id}`)} />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>←</button>
              <span>Page {page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>→</button>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Issue</h3>
              <button className="btn btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input className="form-input" required value={createForm.title} onChange={e => setCreateForm({ ...createForm, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Severity</label>
                  <select className="form-select" required value={createForm.severity} onChange={e => setCreateForm({ ...createForm, severity: e.target.value as IssueCreateRequest['severity'] })}>
                    {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={createForm.component_id || ''} onChange={e => setCreateForm({ ...createForm, component_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={createForm.assignee || ''} onChange={e => setCreateForm({ ...createForm, assignee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Steps to Reproduce</label>
                  <textarea className="form-textarea" value={createForm.steps_to_reproduce || ''} onChange={e => setCreateForm({ ...createForm, steps_to_reproduce: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Issue</h3>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input className="form-input" value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select className="form-select" value={editForm.severity || ''} onChange={e => setEditForm({ ...editForm, severity: e.target.value as IssueUpdateRequest['severity'] })}>
                    {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as IssueUpdateRequest['status'] })}>
                    {ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={editForm.component_id || ''} onChange={e => setEditForm({ ...editForm, component_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={editForm.assignee || ''} onChange={e => setEditForm({ ...editForm, assignee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Steps to Reproduce</label>
                  <textarea className="form-textarea" value={editForm.steps_to_reproduce || ''} onChange={e => setEditForm({ ...editForm, steps_to_reproduce: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution</label>
                  <textarea className="form-textarea" value={editForm.resolution || ''} onChange={e => setEditForm({ ...editForm, resolution: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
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