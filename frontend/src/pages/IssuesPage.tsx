import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_issues, create_issue, update_issue, delete_issue, list_modules, list_team_members } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { IssueResponse, IssueCreate, IssueUpdate, IssueListParams, ModuleResponse, TeamMemberResponse, IssueSeverity, IssueStatus } from '../types';
import { ISSUE_SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';
export default function IssuesPage() {
  const [searchParams] = useSearchParams();
  const [issues, setIssues] = useState<IssueResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<IssueListParams>(() => {
    const initial: IssueListParams = { page: 1, page_size: 20 };
    const status = searchParams.get('status');
    const severity = searchParams.get('severity');
    if (status) initial.status = status as IssueStatus;
    if (severity) initial.severity = severity as IssueSeverity;
    return initial;
  });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<IssueResponse | null>(null);
  const [form, setForm] = useState<IssueCreate>({ title: '', severity: 'medium', module_id: '', status: 'open' });
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { loadModules(); loadTeamMembers(); }, []);
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadModules = async () => {
    try { const res = await list_modules({ page_size: 100 }); setModules(res.items); } catch {}
  };
  const loadTeamMembers = async () => {
    try { const res = await list_team_members({ page_size: 100 }); setTeamMembers(res.items); } catch {}
  };
  const loadData = async () => {
    setLoading(true);
    try { const res = await list_issues(filters); setIssues(res.items); setTotal(res.total); setPage(res.page); } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => { setFilters({ ...filters, search: value || undefined, page: 1 }); }, 300));
  };
  const handleCreate = async () => {
    try { await create_issue(form); setShowModal(false); setForm({ title: '', severity: 'medium', module_id: '', status: 'open' }); loadData(); setToast('Issue created'); } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editing) return;
    const data: IssueUpdate = { title: form.title, description: form.description, severity: form.severity, status: form.status, assigned_to_id: form.assigned_to_id, resolution_notes: form.resolution_notes };
    try { await update_issue(editing.id, data); setShowModal(false); setEditing(null); loadData(); setToast('Issue updated'); } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this issue?')) return;
    try { await delete_issue(id); loadData(); setToast('Issue deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (issue: IssueResponse) => {
    setEditing(issue);
    setForm({ title: issue.title, description: issue.description || '', severity: issue.severity, status: issue.status, module_id: issue.module_id, assigned_to_id: issue.assigned_to_id, resolution_notes: issue.resolution_notes });
    setShowModal(true);
  };
  const openCreate = () => { setEditing(null); setForm({ title: '', severity: 'medium', module_id: modules[0]?.id || '', status: 'open' }); setShowModal(true); };
  const getSeverityPill = (s: IssueSeverity) => {
    const map: Record<IssueSeverity, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${map[s]}`}>{s}</span>;
  };
  const getStatusPill = (s: IssueStatus) => {
    const map: Record<IssueStatus, string> = { open: 'pill-blue', in_progress: 'pill-yellow', resolved: 'pill-green', closed: 'pill-gray' };
    return <span className={`pill ${map[s]}`}>{s.replace('_', ' ')}</span>;
  };
  const columns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => getSeverityPill(v as IssueSeverity) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as IssueStatus) },
    { key: 'module_name', header: 'Module' },
    { key: 'assigned_to_name', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  const totalPages = Math.ceil(total / 20);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Issues</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Issue</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search issues..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="filter-select" onChange={(e) => setFilters({ ...filters, severity: e.target.value as IssueSeverity || undefined, page: 1 })} value={filters.severity || ''}>
            <option value="">All</option>
            {ISSUE_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={(e) => setFilters({ ...filters, status: e.target.value as IssueStatus || undefined, page: 1 })} value={filters.status || ''}>
            <option value="">All</option>
            {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="filter-select" onChange={(e) => setFilters({ ...filters, module_id: e.target.value || undefined, page: 1 })} value={filters.module_id || ''}>
            <option value="">All</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={issues} columns={columns} actions={(row) => (
            <div className="actions">
              <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </div>
          )} />
          {totalPages > 1 && (
            <div className="pagination">
              <button onClick={() => setFilters({ ...filters, page: page - 1 })} disabled={page <= 1}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button onClick={() => setFilters({ ...filters, page: page + 1 })} disabled={page >= totalPages}>Next</button>
            </div>
          )}
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Issue' : 'Create Issue'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as IssueSeverity })}>
                  {ISSUE_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'open'} onChange={(e) => setForm({ ...form, status: e.target.value as IssueStatus })}>
                  {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              {!editing && (
                <div className="form-group">
                  <label className="form-label required">Module</label>
                  <select className="form-select" value={form.module_id} onChange={(e) => setForm({ ...form, module_id: e.target.value })}>
                    <option value="">Select module</option>
                    {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={form.assigned_to_id || ''} onChange={(e) => setForm({ ...form, assigned_to_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.filter((t) => t.is_active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={form.resolution_notes || ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editing ? handleUpdate : handleCreate}>{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}