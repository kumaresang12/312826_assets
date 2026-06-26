import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_issues, list_modules, create_issue, update_issue, delete_issue } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { ISSUE_SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS, ISSUE_TYPE_OPTIONS } from '../types';
import type { IssueResponse, IssueCreate, IssueUpdate, IssueListParams, ModuleResponse, IssueSeverity, IssueStatus, IssueType } from '../types';
export default function IssuesPage() {
  const [searchParams] = useSearchParams();
  const [issues, setIssues] = useState<IssueResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<IssueListParams>({
    page: 1,
    page_size: 20,
    status: searchParams.get('status') as IssueStatus || undefined,
    severity: searchParams.get('severity') as IssueSeverity || undefined,
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingIssue, setEditingIssue] = useState<IssueResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  useEffect(() => {
    const loadModules = async () => {
      try {
        const res = await list_modules({ page_size: 100 });
        setModules(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadModules();
  }, []);
  const loadData = async (params: IssueListParams) => {
    setLoading(true);
    try {
      const res = await list_issues(params);
      setIssues(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async (data: IssueCreate) => {
    try {
      await create_issue(data);
      setShowCreateModal(false);
      setToast('Issue created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async (data: IssueUpdate) => {
    if (!editingIssue) return;
    try {
      await update_issue(editingIssue.id, data);
      setShowEditModal(false);
      setEditingIssue(null);
      setToast('Issue updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this issue?')) return;
    try {
      await delete_issue(id);
      setToast('Issue deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (issue: IssueResponse, newStatus: IssueStatus) => {
    try {
      await update_issue(issue.id, { status: newStatus });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getSeverityPill = (severity: IssueSeverity) => {
    const colors: Record<IssueSeverity, string> = { critical: 'pill-red', major: 'pill-orange', minor: 'pill-gray' };
    return colors[severity];
  };
  const getStatusPill = (status: IssueStatus) => {
    const colors: Record<IssueStatus, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', wont_fix: 'pill-gray' };
    return colors[status];
  };
  const columns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: '#' },
    { key: 'title', header: 'Title', render: (v) => <strong>{v as string}</strong> },
    { key: 'module_name', header: 'Module' },
    { key: 'severity', header: 'Severity', render: (v, row) => <span className={`pill ${getSeverityPill(row.severity)}`}>{v as string}</span> },
    { key: 'issue_type', header: 'Type', render: (v) => (v as string).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div className="status-dropdown" onClick={e => e.stopPropagation()}>
        <span className={`pill ${getStatusPill(row.status)}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
          {row.status.replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {ISSUE_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div onClick={() => setStatusDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Issues</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Report Issue</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search issues..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.module_id || ''} onChange={e => setFilters(f => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Modules</option>
          {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={e => setFilters(f => ({ ...f, severity: e.target.value as IssueSeverity || undefined, page: 1 }))}>
          <option value="">All Severities</option>
          {ISSUE_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as IssueStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={issues} columns={columns} keyField="id" actions={(row) => (
            <>
              <button className="icon-btn" title="Edit" onClick={() => { setEditingIssue(row); setShowEditModal(true); }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
              </button>
            </>
          )} />
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showCreateModal && <CreateIssueModal modules={modules} onClose={() => setShowCreateModal(false)} onSubmit={handleCreate} />}
      {showEditModal && editingIssue && <EditIssueModal issue={editingIssue} onClose={() => { setShowEditModal(false); setEditingIssue(null); }} onSubmit={handleUpdate} />}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
function CreateIssueModal({ modules, onClose, onSubmit }: { modules: ModuleResponse[]; onClose: () => void; onSubmit: (data: IssueCreate) => void }) {
  const [form, setForm] = useState<IssueCreate>({ module_id: '', title: '', severity: 'minor' });
  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSubmit(form); };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">Report Issue</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Module</label>
              <select className="form-select" required value={form.module_id} onChange={e => setForm(f => ({ ...f, module_id: e.target.value }))}>
                <option value="">Select module...</option>
                {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Title</label>
              <input className="form-input" required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Severity</label>
              <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value as IssueSeverity }))}>
                {ISSUE_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Issue Type</label>
              <select className="form-select" value={form.issue_type || 'other'} onChange={e => setForm(f => ({ ...f, issue_type: e.target.value as IssueType }))}>
                {ISSUE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function EditIssueModal({ issue, onClose, onSubmit }: { issue: IssueResponse; onClose: () => void; onSubmit: (data: IssueUpdate) => void }) {
  const [form, setForm] = useState<IssueUpdate>({
    title: issue.title,
    description: issue.description || '',
    severity: issue.severity,
    status: issue.status,
    resolution: issue.resolution || '',
  });
  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSubmit(form); };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">Edit Issue</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Title</label>
              <input className="form-input" required value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Severity</label>
              <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value as IssueSeverity }))}>
                {ISSUE_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Status</label>
              <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as IssueStatus }))}>
                {ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Resolution</label>
              <textarea className="form-textarea" value={form.resolution || ''} onChange={e => setForm(f => ({ ...f, resolution: e.target.value }))} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}