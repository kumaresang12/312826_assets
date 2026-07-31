import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus } from '../types';
import { APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getStatusPillClass(status: ApplicationStatus): string {
  switch (status) {
    case 'not_started': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'on_hold': return 'pill pill-yellow';
    default: return 'pill pill-gray';
  }
}

export default function ApplicationsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ApplicationStatus) || undefined
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({
    name: '',
    description: '',
    status: 'not_started',
    target_completion_date: null,
    tech_lead: null
  });

  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(params);
      setApplications(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounceTimer(timer);
  };

  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', description: '', status: 'not_started', target_completion_date: null, tech_lead: null });
    setModalOpen(true);
  };

  const openEditModal = (app: ApplicationResponse) => {
    setEditItem(app);
    setForm({
      name: app.name,
      description: app.description,
      status: app.status,
      target_completion_date: app.target_completion_date,
      tech_lead: app.tech_lead
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_application(editItem.id, form as ApplicationUpdate);
        setApplications(apps => apps.map(a => a.id === updated.id ? updated : a));
        setToast('Application updated');
      } else {
        const created = await create_application(form);
        setApplications(apps => [...apps, created]);
        setToast('Application created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      setApplications(apps => apps.filter(a => a.id !== id));
      setToast('Application deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={getStatusPillClass(v as ApplicationStatus)}>{v}</span>
    },
    {
      key: 'progress_percent',
      header: 'Progress',
      render: (v) => (
        <div className="progress-wrapper">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${v}%` }} />
          </div>
          <span className="progress-text">{v}%</span>
        </div>
      )
    },
    { key: 'tech_lead', header: 'Tech Lead', render: (v) => v || '-' },
    { key: 'target_completion_date', header: 'Target Date', render: (v) => v || '-' },
    { key: 'total_waves', header: 'Waves' },
    { key: 'completed_waves', header: 'Completed' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => openEditModal(row)}>✏️</button>
          <button className="action-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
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
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Application</button>
      </div>

      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          defaultValue={filters.search || ''}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: (e.target.value as ApplicationStatus) || undefined }))}
        >
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card">
        <DataTable
          data={applications}
          columns={columns}
          loading={loading}
          onRowClick={(row) => navigate(`/applications/${row.id}`)}
          emptyMessage="No applications found. Create your first application!"
        />
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'Create Application'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status || 'not_started'}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}
                >
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Completion Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.target_completion_date || ''}
                  onChange={e => setForm(f => ({ ...f, target_completion_date: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tech Lead</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.tech_lead || ''}
                  onChange={e => setForm(f => ({ ...f, tech_lead: e.target.value || null }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>
                {editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}