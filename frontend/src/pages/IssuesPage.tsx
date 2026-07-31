import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_issues, create_issue, update_issue, delete_issue, list_phases, list_components } from '../api-client';
import type { IssueResponse, IssueCreate, IssueUpdate, PhaseResponse, ComponentResponse, Severity, IssueStatus } from '../types';
import { SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const severityPillClass: Record<Severity, string> = {
  p0: 'pill-red',
  p1: 'pill-orange',
  p2: 'pill-yellow',
  p3: 'pill-gray',
};
const issueStatusPillClass: Record<IssueStatus, string> = {
  open: 'pill-red',
  in_progress: 'pill-blue',
  resolved: 'pill-green',
  closed: 'pill-gray',
  wont_fix: 'pill-gray',
};
export default function IssuesPage() {
  const [searchParams] = useSearchParams();
  const [issues, setIssues] = useState<IssueResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState(searchParams.get('severity') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [phaseFilter, setPhaseFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IssueResponse | null>(null);
  const [form, setForm] = useState<IssueCreate | IssueUpdate>({ title: '', severity: 'p2' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadRefs = async () => {
    try {
      const [phasesData, componentsData] = await Promise.all([list_phases(), list_components({ page_size: 100 })]);
      setPhases(phasesData);
      setComponents(componentsData.items);
    } catch {}
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_issues({
        search: search || undefined,
        severity: severityFilter || undefined,
        status: statusFilter || undefined,
        phase_id: phaseFilter || undefined,
        page,
        page_size: 20,
      });
      setIssues(data.items);
      setTotalPages(data.total_pages);
      setTotal(data.total);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadRefs(); }, []);
  useEffect(() => { loadData(); }, [severityFilter, statusFilter, phaseFilter, page]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setPage(1); loadData(); }, 300);
    setDebounce(t);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', severity: 'p2' });
    setModalOpen(true);
  };
  const openEdit = (issue: IssueResponse) => {
    setEditing(issue);
    setForm({
      title: issue.title,
      description: issue.description || '',
      severity: issue.severity,
      component_id: issue.component_id,
      phase_id: issue.phase_id,
      assignee: issue.assignee,
      root_cause: issue.root_cause,
      status: issue.status,
      resolution: issue.resolution,
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) {
        const updateData: IssueUpdate = { ...form };
        await update_issue(editing.id, updateData);
        setToast('Issue updated successfully');
      } else {
        const createData: IssueCreate = {
          title: form.title!,
          severity: form.severity!,
          description: form.description,
          component_id: form.component_id,
          phase_id: form.phase_id,
          assignee: form.assignee,
          root_cause: form.root_cause,
        };
        await create_issue(createData);
        setToast('Issue created successfully');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this issue?')) return;
    try {
      await delete_issue(id);
      setToast('Issue deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill ${severityPillClass[v as Severity]}`}>{String(v).toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${issueStatusPillClass[v as IssueStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'component_name', header: 'Component', render: (v) => v || '-' },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Issues</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Issue</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search issues..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="filter-select" value={severityFilter} onChange={(e) => { setSeverityFilter(e.target.value); setPage(1); }}>
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Statuses</option>
          {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={phaseFilter} onChange={(e) => { setPhaseFilter(e.target.value); setPage(1); }}>
          <option value="">All Phases</option>
          {phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={issues}
          columns={columns}
          loading={loading}
          emptyMessage="No issues found."
          actions={(row) => (
            <>
              <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="icon-btn icon-btn-danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Issue' : 'Create Issue'}</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity <span className="required">*</span></label>
                <select className="form-select" value={form.severity || 'p2'} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}>
                  {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || null })}>
                  <option value="">No Component</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={form.phase_id || ''} onChange={(e) => setForm({ ...form, phase_id: e.target.value || null })}>
                  <option value="">No Phase</option>
                  {phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Root Cause</label>
                <textarea className="form-textarea" value={form.root_cause || ''} onChange={(e) => setForm({ ...form, root_cause: e.target.value || null })} />
              </div>
              {editing && (
                <>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={(form as IssueUpdate).status || editing.status} onChange={(e) => setForm({ ...form, status: e.target.value as IssueStatus })}>
                      {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Resolution</label>
                    <textarea className="form-textarea" value={(form as IssueUpdate).resolution || ''} onChange={(e) => setForm({ ...form, resolution: e.target.value || null })} />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.title}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}