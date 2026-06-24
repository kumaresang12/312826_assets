import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { list_issues, create_issue, update_issue, delete_issue, get_issue, list_applications } from '../api-client';
import type { IssueResponse, IssueCreate, IssueUpdate, IssueListParams, IssueSeverity, IssueStatus, ApplicationResponse } from '../types';
import { ISSUE_SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function IssuesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<IssueResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IssueListParams>({
    page: 1,
    page_size: 20,
    status: (searchParams.get('status') as IssueStatus) || undefined,
    severity: (searchParams.get('severity') as IssueSeverity) || undefined
  });
  const [sortKey, setSortKey] = useState<keyof IssueResponse>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<IssueResponse | null>(null);
  const [form, setForm] = useState<IssueCreate>({ title: '', application_id: '', severity: 'medium' });
  const [submitting, setSubmitting] = useState(false);
  const [detailItem, setDetailItem] = useState<IssueResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [severityDropdown, setSeverityDropdown] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  useEffect(() => { list_applications({ page_size: 100 }).then(d => setApplications(d.items)).catch(() => {}); }, []);
  const loadData = useCallback(async (params: IssueListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_issues({ ...params, sort_by: sortKey as IssueListParams['sort_by'], order: sortOrder });
      setItems(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [sortKey, sortOrder]);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => {
    if (id) {
      setDetailLoading(true);
      get_issue(id).then(setDetailItem).catch(e => setError((e as Error).message)).finally(() => setDetailLoading(false));
    } else {
      setDetailItem(null);
    }
  }, [id]);
  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }
  }, [toast]);
  const handleSearch = (v: string) => {
    setSearchInput(v);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: v || undefined, page: 1 })), 300));
  };
  const handleSort = (key: keyof IssueResponse) => {
    if (sortKey === key) setSortOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortOrder('asc'); }
  };
  const openCreate = () => { setEditItem(null); setForm({ title: '', application_id: applications[0]?.id || '', severity: 'medium' }); setShowModal(true); };
  const openEdit = (item: IssueResponse) => {
    setEditItem(item);
    setForm({ title: item.title, description: item.description || '', application_id: item.application_id, severity: item.severity, status: item.status, assigned_to: item.assigned_to, resolution_notes: item.resolution_notes });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_issue(editItem.id, form as IssueUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        if (detailItem?.id === updated.id) setDetailItem(updated);
        setToast('Issue updated');
      } else {
        const created = await create_issue(form);
        setItems([created, ...items]);
        setToast('Issue created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: IssueResponse) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await delete_issue(item.id);
      setItems(items.filter(i => i.id !== item.id));
      setToast('Issue deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSeverityChange = async (item: IssueResponse, newSeverity: IssueSeverity) => {
    try {
      const updated = await update_issue(item.id, { severity: newSeverity });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      if (detailItem?.id === updated.id) setDetailItem(updated);
      setSeverityDropdown(null);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: IssueResponse, newStatus: IssueStatus) => {
    try {
      const updated = await update_issue(item.id, { status: newStatus });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      if (detailItem?.id === updated.id) setDetailItem(updated);
      setStatusDropdown(null);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const severityColors: Record<string, string> = { critical: 'red', high: 'orange', medium: 'yellow', low: 'green' };
  const statusColors: Record<string, string> = { open: 'red', in_progress: 'blue', resolved: 'green', closed: 'gray' };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const columns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: 'Issue #' },
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'severity', header: 'Severity', render: (_, row) => (
      <div style={{ position: 'relative' }}>
        <span className={`pill pill-${severityColors[row.severity]}`} onClick={e => { e.stopPropagation(); setSeverityDropdown(severityDropdown === row.id ? null : row.id); }}>{row.severity}</span>
        {severityDropdown === row.id && (
          <div className="dropdown" onClick={e => e.stopPropagation()}>
            {ISSUE_SEVERITY_OPTIONS.map(s => <div key={s} className="dropdown-item" onClick={() => handleSeverityChange(row, s)}>{s}</div>)}
          </div>
        )}
      </div>
    )},
    { key: 'status', header: 'Status', render: (_, row) => (
      <div style={{ position: 'relative' }}>
        <span className={`pill pill-${statusColors[row.status]}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>{row.status.replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="dropdown" onClick={e => e.stopPropagation()}>
            {ISSUE_STATUS_OPTIONS.map(s => <div key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>)}
          </div>
        )}
      </div>
    )},
    { key: 'assigned_to', header: 'Assigned To', render: v => v || '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', sortable: false, render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )}
  ];
  if (id && detailItem) {
    return (
      <div>
        <button className="back-btn" onClick={() => navigate('/issues')}>← Back to Issues</button>
        <div className="page-header">
          <h1 className="page-title">{detailItem.issue_number}: {detailItem.title}</h1>
          <button className="btn btn-primary" onClick={() => openEdit(detailItem)}>Edit</button>
        </div>
        {detailLoading ? <div className="loading">Loading...</div> : (
          <div className="card">
            <div className="card-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Application</div><div className="detail-value">{detailItem.application_name}</div></div>
                <div className="detail-item"><div className="detail-label">Severity</div><div className="detail-value"><span className={`pill pill-${severityColors[detailItem.severity]}`}>{detailItem.severity}</span></div></div>
                <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${statusColors[detailItem.status]}`}>{detailItem.status.replace('_', ' ')}</span></div></div>
                <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{detailItem.assigned_to || '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(detailItem.created_at).toLocaleString()}</div></div>
                <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(detailItem.updated_at).toLocaleString()}</div></div>
              </div>
              {detailItem.description && <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{detailItem.description}</div></div>}
              {detailItem.resolution_notes && <div style={{ marginTop: '1rem' }}><div className="detail-label">Resolution Notes</div><div className="detail-value">{detailItem.resolution_notes}</div></div>}
            </div>
          </div>
        )}
        {showModal && <Modal />}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }
  function Modal() {
    return (
      <div className="modal-overlay" onClick={() => setShowModal(false)}>
        <div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <span className="modal-title">{editItem ? 'Edit Issue' : 'Add Issue'}</span>
            <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
          </div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
            {!editItem && <div className="form-group"><label className="form-label required">Application</label><select className="form-select" value={form.application_id} onChange={e => setForm({ ...form, application_id: e.target.value })}><option value="">Select...</option>{applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>}
            <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as IssueSeverity })}>{ISSUE_SEVERITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
            {editItem && <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as IssueStatus })}>{ISSUE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}</select></div>}
            <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value || null })} /></div>
            {editItem && <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={form.resolution_notes || ''} onChange={e => setForm({ ...form, resolution_notes: e.target.value || null })} /></div>}
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.title || (!editItem && !form.application_id)}>{submitting ? 'Saving...' : 'Save'}</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Issues</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Issue</button>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Search</label><input className="filter-input" placeholder="Search..." value={searchInput} onChange={e => handleSearch(e.target.value)} /></div>
        <div className="filter-group"><label className="filter-label">Application</label><select className="filter-select" value={filters.application_id || ''} onChange={e => setFilters({ ...filters, application_id: e.target.value || undefined, page: 1 })}><option value="">All</option>{applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Severity</label><select className="filter-select" value={filters.severity || ''} onChange={e => setFilters({ ...filters, severity: e.target.value as IssueSeverity || undefined, page: 1 })}><option value="">All</option>{ISSUE_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as IssueStatus || undefined, page: 1 })}><option value="">All</option>{ISSUE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
      </div>
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : items.length === 0 ? (
            <div className="empty-state"><p>No issues found.</p><button className="btn btn-primary" onClick={openCreate}>Add Issue</button></div>
          ) : (
            <DataTable<IssueResponse> data={items} columns={columns} onSort={handleSort} sortKey={sortKey} sortOrder={sortOrder} onRowClick={row => navigate(`/issues/${row.id}`)} />
          )}
        </div>
      </div>
      {total > (filters.page_size || 20) && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1rem' }}>
          <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
          <span style={{ padding: '0.5rem' }}>Page {filters.page || 1} of {Math.ceil(total / (filters.page_size || 20))}</span>
          <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {showModal && <Modal />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}