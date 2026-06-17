import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, Wave, ApplicationStatus } from '../types';
import { WAVE_OPTIONS, APPLICATION_STATUS_OPTIONS, WAVE_LABELS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: '',
    wave: (searchParams.get('wave') as Wave) || undefined,
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    sort_by: 'name',
    order: 'asc',
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({ name: '', wave: 'WAVE_0', source_environment: '', target_aws_services: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(params);
      setApplications(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as ApplicationListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', wave: 'WAVE_0', source_environment: '', target_aws_services: '' });
    setShowModal(true);
  };
  const openEdit = (item: ApplicationResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      wave: item.wave,
      status: item.status,
      source_environment: item.source_environment,
      target_aws_services: item.target_aws_services,
      target_completion_date: item.target_completion_date || '',
      owner: item.owner || '',
      estimated_downtime_hours: item.estimated_downtime_hours || undefined,
      notes: item.notes || ''
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_application(editItem.id, form as ApplicationUpdate);
        setApplications(apps => apps.map(a => a.id === updated.id ? updated : a));
        showToast('Application updated', 'success');
      } else {
        await create_application(form);
        loadData(filters);
        showToast('Application created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: ApplicationResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this application and all its tasks?')) return;
    try {
      await delete_application(item.id);
      setApplications(apps => apps.filter(a => a.id !== item.id));
      showToast('Application deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (item: ApplicationResponse, newStatus: ApplicationStatus) => {
    try {
      const updated = await update_application(item.id, { status: newStatus });
      setApplications(apps => apps.map(a => a.id === updated.id ? updated : a));
      setStatusDropdown(null);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusClass = (status: ApplicationStatus) => {
    switch (status) {
      case 'completed': return 'pill-green';
      case 'in_progress': return 'pill-blue';
      case 'blocked': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'wave', header: 'Wave', sortable: true, render: (v) => WAVE_LABELS[v as Wave] || v },
    { key: 'status', header: 'Status', sortable: true, render: (v, row) => (
      <div className="pill-wrapper">
        <span className={`pill ${getStatusClass(v as ApplicationStatus)}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
          {(v as string).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="inline-dropdown">
            {APPLICATION_STATUS_OPTIONS.map(s => (
              <div key={s} className="inline-dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(row, s); }}>
                {s.replace('_', ' ')}
              </div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'owner', header: 'Owner', render: (v) => v || '-' },
    { key: 'target_aws_services', header: 'Target AWS Services' },
    { key: 'target_completion_date', header: 'Target Date', sortable: true, render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'task_count', header: 'Tasks', render: (_, row) => <span className="task-count">{row.completed_task_count}/{row.task_count}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={(e) => openEdit(row, e)} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button className="action-btn danger" onClick={(e) => handleDelete(row, e)} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
          </svg>
        </button>
      </div>
    )}
  ];
  return (
    <div onClick={() => setStatusDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Application
        </button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search applications..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-input" value={filters.wave || ''} onChange={e => setFilters(f => ({ ...f, wave: e.target.value as Wave || undefined, page: 1 }))}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map(w => <option key={w} value={w}>{WAVE_LABELS[w]}</option>)}
        </select>
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ApplicationStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <DataTable
        data={applications}
        columns={columns}
        loading={loading}
        onRowClick={(row) => navigate(`/applications/${row.id}`)}
        sortBy={filters.sort_by}
        order={filters.order}
        onSort={handleSort}
        emptyMessage="No applications found. Click +Add Application to get started."
      />
      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span>Page {page} of {totalPages} ({total} total)</span>
          <button disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'Add Application'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-input" value={form.wave} onChange={e => setForm(f => ({ ...f, wave: e.target.value as Wave }))}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>{WAVE_LABELS[w]}</option>)}
                </select>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status || 'not_started'} onChange={e => setForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>
                    {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Source Environment</label>
                <input className="form-input" value={form.source_environment} onChange={e => setForm(f => ({ ...f, source_environment: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target AWS Services</label>
                <input className="form-input" value={form.target_aws_services} onChange={e => setForm(f => ({ ...f, target_aws_services: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Completion Date</label>
                <input type="date" className="form-input" value={form.target_completion_date || ''} onChange={e => setForm(f => ({ ...f, target_completion_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={form.owner || ''} onChange={e => setForm(f => ({ ...f, owner: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Downtime (hours)</label>
                <input type="number" min="0" step="0.5" className="form-input" value={form.estimated_downtime_hours || ''} onChange={e => setForm(f => ({ ...f, estimated_downtime_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.wave || !form.source_environment || !form.target_aws_services}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}