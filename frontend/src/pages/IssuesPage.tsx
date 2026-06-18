import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_issues, create_issue, update_issue, delete_issue, list_applications } from '../api-client';
import type { IssueResponse, IssueCreate, IssueUpdate, IssueListParams, IssueStatus, Severity, ApplicationResponse } from '../types';
import { ISSUE_STATUS_OPTIONS, SEVERITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPill(status: IssueStatus) {
  const colors: Record<IssueStatus, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
}
function getSeverityPill(severity: Severity) {
  const colors: Record<Severity, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
  return <span className={`pill ${colors[severity]}`}>{severity}</span>;
}
export default function IssuesPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<IssueResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IssueListParams>({
    search: '',
    status: (searchParams.get('status') as IssueStatus) || undefined,
    severity: (searchParams.get('severity') as Severity) || undefined,
    application_id: undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<IssueResponse | null>(null);
  const [form, setForm] = useState<IssueCreate & Partial<IssueUpdate>>({ title: '', description: '', application_id: '', severity: 'medium' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadApps = async () => {
      try {
        const res = await list_applications({ page_size: 100 });
        setApplications(res.items);
      } catch (e) { console.error(e); }
    };
    loadApps();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const loadData = async (params: IssueListParams) => {
    setLoading(true);
    try {
      const res = await list_issues(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', description: '', application_id: '', severity: 'medium', reported_by: '', assigned_to: '' });
    setShowModal(true);
  };
  const openEdit = (item: IssueResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description,
      application_id: item.application_id,
      severity: item.severity,
      status: item.status,
      reported_by: item.reported_by || '',
      assigned_to: item.assigned_to || '',
      resolution_notes: item.resolution_notes || '',
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updatePayload: IssueUpdate = {
          title: form.title,
          description: form.description,
          severity: form.severity,
          status: form.status,
          reported_by: form.reported_by || null,
          assigned_to: form.assigned_to || null,
          resolution_notes: form.resolution_notes || null,
        };
        const updated = await update_issue(editItem.id, updatePayload);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Issue updated');
      } else {
        const createPayload: IssueCreate = {
          title: form.title,
          description: form.description,
          application_id: form.application_id,
          severity: form.severity,
          reported_by: form.reported_by || null,
          assigned_to: form.assigned_to || null,
        };
        const created = await create_issue(createPayload);
        setItems((prev) => [created, ...prev]);
        setToast('Issue created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: IssueResponse) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await delete_issue(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Issue deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'severity', header: 'Severity', render: (v) => getSeverityPill(v as Severity) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as IssueStatus) },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Issues</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Issue</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.application_id || ''} onChange={(e) => setFilters({ ...filters, application_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Applications</option>
          {applications.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value as IssueStatus) || undefined, page: 1 })}>
          <option value="">All Status</option>
          {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => setFilters({ ...filters, severity: (e.target.value as Severity) || undefined, page: 1 })}>
          <option value="">All Severity</option>
          {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={items}
            columns={columns}
            actions={(row) => (
              <div className="actions">
                <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="action-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )}
          />
        )}
      </div>
      <div className="pagination">
        <div className="pagination-info">Showing {items.length} of {total} issues</div>
        <div className="pagination-controls">
          <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
          <button className="btn btn-sm btn-secondary" disabled={items.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Issue' : 'Add Issue'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              {!editItem && <div className="form-group"><label className="form-label required">Application</label><select className="form-select" value={form.application_id || ''} onChange={(e) => setForm({ ...form, application_id: e.target.value })}><option value="">Select application</option>{applications.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>}
              <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" value={form.severity || ''} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}>{SEVERITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}</select></div>
              {editItem && <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as IssueStatus })}>{ISSUE_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}</select></div>}
              <div className="form-group"><label className="form-label">Reported By</label><input className="form-input" value={form.reported_by || ''} onChange={(e) => setForm({ ...form, reported_by: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value || null })} /></div>
              {editItem && <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={form.resolution_notes || ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value || null })} /></div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}