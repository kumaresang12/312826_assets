import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_migration_issues, create_migration_issue, update_migration_issue, delete_migration_issue, list_components } from '../api-client';
import type { MigrationIssue, MigrationIssueCreate, MigrationIssueUpdate, MigrationIssueListParams, Component, IssueSeverity, IssueStatus } from '../types';
import { ISSUE_SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MigrationIssuesPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<MigrationIssue[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<MigrationIssueListParams>({
    search: '',
    severity: (searchParams.get('severity') as IssueSeverity) || undefined,
    status: (searchParams.get('status') as IssueStatus) || undefined,
    component_id: undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MigrationIssue | null>(null);
  const [form, setForm] = useState<MigrationIssueCreate>({ title: '', severity: 'medium', status: 'open' });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: MigrationIssueListParams) => {
    setLoading(true);
    try {
      const res = await list_migration_issues(params);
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
    } catch (e) { /* ignore */ }
  };
  useEffect(() => { loadComponents(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', severity: 'medium', status: 'open' });
    setModalOpen(true);
  };
  const openEdit = (item: MigrationIssue) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description || undefined,
      severity: item.severity,
      status: item.status,
      component_id: item.component_id || undefined,
      resolution: item.resolution || undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_migration_issue(editItem.id, form as MigrationIssueUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Issue updated');
      } else {
        const created = await create_migration_issue(form);
        setItems((prev) => [created, ...prev]);
        setToast('Issue created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this issue?')) return;
    try {
      await delete_migration_issue(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setToast('Issue deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: MigrationIssue, status: IssueStatus) => {
    try {
      const updated = await update_migration_issue(item.id, { status });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<MigrationIssue>[] = [
    { key: 'issue_number', header: 'Issue #' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={(e) => handleStatusChange(row, e.target.value as IssueStatus)}>
        {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'component_name', header: 'Component', render: (v) => String(v || '-') },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Issues</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Issue</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => setFilters((f) => ({ ...f, severity: (e.target.value as IssueSeverity) || undefined, page: 1 }))}>
          <option value="">All Severity</option>
          {ISSUE_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as IssueStatus) || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.component_id || ''} onChange={(e) => setFilters((f) => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Components</option>
          {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={items}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editItem ? 'Edit Issue' : 'Add Issue'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity *</label>
                <select className="form-select" value={form.severity} onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value as IssueSeverity }))}>
                  {ISSUE_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'open'} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as IssueStatus }))}>
                  {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm((f) => ({ ...f, component_id: e.target.value || undefined }))}>
                  <option value="">None</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution</label>
                <textarea className="form-textarea" value={form.resolution || ''} onChange={(e) => setForm((f) => ({ ...f, resolution: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}