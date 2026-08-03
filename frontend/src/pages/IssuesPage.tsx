import React, { useState, useEffect } from 'react';
import { list_issues, create_issue, update_issue, delete_issue, list_components, list_team_members } from '../api-client';
import type { IssueResponse, IssueCreate, IssueUpdate, IssueListParams, ComponentResponse, TeamMemberResponse, IssueSeverity, IssueStatus } from '../types';
import { ISSUE_SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { useSearchParams } from 'react-router-dom';
const IssuesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [issues, setIssues] = useState<IssueResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IssueListParams>(() => {
    const initial: IssueListParams = {};
    const status = searchParams.get('status');
    const severity = searchParams.get('severity');
    if (status) initial.status = status as IssueStatus;
    if (severity) initial.severity = severity as IssueSeverity;
    return initial;
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<IssueResponse | null>(null);
  const [form, setForm] = useState<IssueCreate>({ title: '', severity: 'p2', status: 'open' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [compRes, teamRes] = await Promise.all([list_components({ page_size: 100 }), list_team_members({ page_size: 100 })]);
        setComponents(compRes.items);
        setTeamMembers(teamRes.items);
      } catch (e) { console.error(e); }
    };
    loadRefs();
  }, []);
  useEffect(() => { loadData(); }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_issues({ ...filters, page, page_size: 20 });
      setIssues(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters((f) => ({ ...f, search: value || undefined })); setPage(1); }, 300));
  };
  const handleFilterChange = (key: keyof IssueListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const getSeverityPill = (severity: IssueSeverity) => {
    const map: Record<IssueSeverity, string> = { p0: 'pill-red', p1: 'pill-orange', p2: 'pill-yellow', p3: 'pill-gray' };
    return map[severity] || 'pill-gray';
  };
  const getStatusPill = (status: IssueStatus) => {
    const map: Record<IssueStatus, string> = { open: 'pill-red', investigating: 'pill-yellow', resolved: 'pill-green', closed: 'pill-gray' };
    return map[status] || 'pill-gray';
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', severity: 'p2', status: 'open' });
    setModalOpen(true);
  };
  const openEdit = (item: IssueResponse) => {
    setEditItem(item);
    setForm({ title: item.title, description: item.description, severity: item.severity, status: item.status, component_id: item.component_id, assigned_to: item.assigned_to, resolution: item.resolution });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_issue(editItem.id, form as IssueUpdate);
        setIssues((list) => list.map((i) => (i.id === updated.id ? updated : i)));
        showToast('Issue updated');
      } else {
        const created = await create_issue(form);
        setIssues((list) => [...list, created]);
        showToast('Issue created');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this issue?')) return;
    try {
      await delete_issue(id);
      setIssues((list) => list.filter((i) => i.id !== id));
      showToast('Issue deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleSeverityChange = async (item: IssueResponse, severity: IssueSeverity) => {
    try {
      const updated = await update_issue(item.id, { severity });
      setIssues((list) => list.map((i) => (i.id === updated.id ? updated : i)));
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: IssueResponse, status: IssueStatus) => {
    try {
      const updated = await update_issue(item.id, { status });
      setIssues((list) => list.map((i) => (i.id === updated.id ? updated : i)));
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const columns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: '#', render: (v) => <span style={{ fontFamily: 'monospace' }}>{v}</span> },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={(e) => { e.stopPropagation(); handleSeverityChange(row, e.target.value as IssueSeverity); }} onClick={(e) => e.stopPropagation()} style={{ background: 'transparent' }}>
        {ISSUE_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
      </select>
    ) },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={(e) => { e.stopPropagation(); handleStatusChange(row, e.target.value as IssueStatus); }} onClick={(e) => e.stopPropagation()}>
        {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    ) },
    { key: 'component_name', header: 'Component', render: (v) => v || '—' },
    { key: 'assigned_to_name', header: 'Assigned To', render: (v) => v || '—' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    ) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Issues</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Issue</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" className="filter-input" placeholder="Search by title..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Severity</label>
          <select className="filter-select" value={filters.severity || ''} onChange={(e) => handleFilterChange('severity', e.target.value)}>
            <option value="">All</option>
            {ISSUE_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Component</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('component_id', e.target.value)}>
            <option value="">All</option>
            {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Assigned To</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('assigned_to', e.target.value)}>
            <option value="">All</option>
            {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading issues...</div>
        ) : issues.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <p>No issues found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Report your first issue</button>
          </div>
        ) : (
          <>
            <DataTable data={issues} columns={columns} keyField="id" onRowClick={(row) => openEdit(row)} />
            <div className="pagination">
              <span className="pagination-info">Showing {issues.length} of {total} issues</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Issue' : 'Add Issue'}</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Severity <span className="required">*</span></label>
                  <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as IssueSeverity })}>
                    {ISSUE_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select className="form-select" value={form.status || 'open'} onChange={(e) => setForm({ ...form, status: e.target.value as IssueStatus })}>
                    {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Component</label>
                  <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || null })}>
                    <option value="">None</option>
                    {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Assigned To</label>
                  <select className="form-select" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Resolution</label>
                <textarea className="form-textarea" value={form.resolution || ''} onChange={(e) => setForm({ ...form, resolution: e.target.value })} placeholder="Describe the resolution..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.title}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default IssuesPage;