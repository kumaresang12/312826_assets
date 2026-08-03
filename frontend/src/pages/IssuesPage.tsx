import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_issues, create_issue, update_issue, delete_issue, list_components, list_team_members } from '../api-client';
import type { IssueResponse, IssueCreate, IssueUpdate, IssueListParams, ComponentResponse, TeamMemberResponse } from '../types';
import { SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

const severityColors: Record<string, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-green' };
const statusColors: Record<string, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };

export default function IssuesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<IssueResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<IssueListParams>({
    search: searchParams.get('search') || '',
    severity: (searchParams.get('severity') as IssueListParams['severity']) || undefined,
    status: (searchParams.get('status') as IssueListParams['status']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<IssueResponse | null>(null);
  const [form, setForm] = useState<IssueCreate>({ title: '', severity: 'medium' });
  const [saving, setSaving] = useState(false);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [severityDropdown, setSeverityDropdown] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: IssueListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_issues(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRelated = async () => {
    try {
      const [compRes, teamRes] = await Promise.all([
        list_components({ page_size: 100 }),
        list_team_members({ page_size: 100 }),
      ]);
      setComponents(compRes.items);
      setTeamMembers(teamRes.items);
    } catch {}
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadRelated();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300));
  };

  const handleCreate = () => {
    setEditItem(null);
    setForm({ title: '', severity: 'medium' });
    setModalOpen(true);
  };

  const handleEdit = (item: IssueResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description || '',
      severity: item.severity,
      component_id: item.component_id,
      assignee_id: item.assignee_id,
    });
    setModalOpen(true);
  };

  const handleDelete = async (item: IssueResponse) => {
    if (!window.confirm(`Delete issue "${item.title}"?`)) return;
    try {
      await delete_issue(item.id);
      setToast('Issue deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: IssueUpdate = {
          ...form,
          status: (form as IssueUpdate).status || editItem.status,
          resolution_notes: (form as IssueUpdate).resolution_notes,
        };
        await update_issue(editItem.id, updateData);
        setToast('Issue updated');
      } else {
        await create_issue(form);
        setToast('Issue created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleSeverityChange = async (item: IssueResponse, newSeverity: string) => {
    try {
      await update_issue(item.id, { severity: newSeverity as IssueUpdate['severity'] });
      setSeverityDropdown(null);
      loadData(filters);
      setToast('Severity updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: IssueResponse, newStatus: string) => {
    try {
      await update_issue(item.id, { status: newStatus as IssueUpdate['status'] });
      setStatusDropdown(null);
      loadData(filters);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    {
      key: 'severity',
      header: 'Severity',
      render: (_, row) => (
        <div style={{ position: 'relative' }}>
          <span className={`pill ${severityColors[row.severity]}`} onClick={(e) => { e.stopPropagation(); setSeverityDropdown(severityDropdown === row.id ? null : row.id); }}>
            {row.severity}
          </span>
          {severityDropdown === row.id && (
            <div className="inline-dropdown" onClick={(e) => e.stopPropagation()}>
              {SEVERITY_OPTIONS.map((s) => (
                <div key={s} className="inline-dropdown-option" onClick={() => handleSeverityChange(row, s)}>{s}</div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div style={{ position: 'relative' }}>
          <span className={`pill ${statusColors[row.status]}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="inline-dropdown" onClick={(e) => e.stopPropagation()}>
              {ISSUE_STATUS_OPTIONS.map((s) => (
                <div key={s} className="inline-dropdown-option" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'component_name', header: 'Component', render: (v) => v || '—' },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v || '—' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Issues</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Issue</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search issues..." defaultValue={filters.search} onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value as IssueListParams['severity'] || undefined, page: 1 }))}>
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as IssueListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : error ? (
          <div className="empty-state"><p>Error: {error}</p></div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🐛</div>
            <p>No issues found</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={handleCreate}>Add First Issue</button>
          </div>
        ) : (
          <>
            <DataTable<IssueResponse>
              data={items}
              columns={columns}
              actions={(row) => (
                <>
                  <button className="btn-icon" onClick={(e) => { e.stopPropagation(); navigate(`/issues/${row.id}`); }} title="View">👁</button>
                  <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleEdit(row); }} title="Edit">✏️</button>
                  <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages} ({total} items)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Issue' : 'Add Issue'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Severity <span className="required">*</span></label>
                  <select className="form-select" value={form.severity} onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value as IssueCreate['severity'] }))}>
                    {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-select" value={(form as IssueUpdate).status || editItem.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as IssueUpdate['status'] }))}>
                      {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm((f) => ({ ...f, component_id: e.target.value || null }))}>
                    <option value="">None</option>
                    {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={form.assignee_id || ''} onChange={(e) => setForm((f) => ({ ...f, assignee_id: e.target.value || null }))}>
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Resolution Notes</label>
                    <textarea className="form-textarea" value={(form as IssueUpdate).resolution_notes || ''} onChange={(e) => setForm((f) => ({ ...f, resolution_notes: e.target.value }))} />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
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