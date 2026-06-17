import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application, list_waves, create_execution } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, WaveResponse, ApplicationStatus, TargetEnvironment } from '../types';
import { APPLICATION_STATUS_OPTIONS, TARGET_ENVIRONMENT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: '',
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    wave_id: undefined,
    environment: undefined,
    page: 1,
    page_size: 20,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({
    name: '',
    description: '',
    owner: '',
    target_environment: 'development',
    priority: 3,
    wave_id: null,
    dependencies: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadWaves = async () => {
      try {
        const data = await list_waves({ page_size: 100 });
        setWaves(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadWaves();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_applications(filters);
      setApplications(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300);
    setDebounce(timeout);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_application(form);
      showToast('Application created', 'success');
      setShowModal(false);
      resetForm();
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingApp) return;
    setSubmitting(true);
    try {
      const updateData: ApplicationUpdate = {
        name: form.name,
        description: form.description,
        owner: form.owner,
        target_environment: form.target_environment,
        priority: form.priority,
        wave_id: form.wave_id,
        dependencies: form.dependencies,
        notes: form.notes,
      };
      await update_application(editingApp.id, updateData);
      showToast('Application updated', 'success');
      setShowModal(false);
      setEditingApp(null);
      resetForm();
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (app: ApplicationResponse) => {
    if (!window.confirm(`Delete application "${app.name}"?`)) return;
    try {
      await delete_application(app.id);
      showToast('Application deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (app: ApplicationResponse, newStatus: ApplicationStatus) => {
    try {
      await update_application(app.id, { status: newStatus });
      showToast('Status updated', 'success');
      setStatusDropdown(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStartMigration = async (app: ApplicationResponse) => {
    try {
      await create_execution({ application_id: app.id, wave_id: app.wave_id });
      showToast('Migration started', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (app: ApplicationResponse) => {
    setEditingApp(app);
    setForm({
      name: app.name,
      description: app.description || '',
      owner: app.owner,
      target_environment: app.target_environment,
      priority: app.priority,
      wave_id: app.wave_id,
      dependencies: app.dependencies || '',
      notes: app.notes || '',
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      owner: '',
      target_environment: 'development',
      priority: 3,
      wave_id: null,
      dependencies: '',
      notes: '',
    });
  };
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'pending': return 'pill-gray';
      case 'in_progress': return 'pill-blue';
      case 'migrated': return 'pill-green';
      case 'failed': return 'pill-red';
      case 'rollback': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'owner', header: 'Owner' },
    { key: 'target_environment', header: 'Environment', render: (v) => <span className="pill pill-blue">{String(v)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div className="status-dropdown">
          <span
            className={`pill ${getStatusClass(String(v))}`}
            style={{ cursor: 'pointer' }}
            onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
          >
            {String(v)}
          </span>
          {statusDropdown === row.id && (
            <div className="status-dropdown-menu">
              {APPLICATION_STATUS_OPTIONS.map((s) => (
                <div key={s} className="status-dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(row, s); }}>
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (v) => {
        const labels = ['', 'Critical', 'High', 'Medium', 'Low', 'Lowest'];
        return <span className={`pill priority-${v}`}>{labels[Number(v)]}</span>;
      },
    },
    { key: 'wave_name', header: 'Wave', render: (v) => v ? String(v) : '—' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => navigate(`/applications/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
          <button className="btn btn-sm btn-primary" onClick={() => handleStartMigration(row)} disabled={row.status === 'in_progress'}>
            Start Migration
          </button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingApp(null); setShowModal(true); }}>
          + Add Application
        </button>
      </div>
      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name..."
            onChange={(e) => handleSearch(e.target.value)}
          />
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as ApplicationStatus || undefined, page: 1 })}
          >
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select
            className="filter-select"
            value={filters.wave_id || ''}
            onChange={(e) => setFilters({ ...filters, wave_id: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Waves</option>
            {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <select
            className="filter-select"
            value={filters.environment || ''}
            onChange={(e) => setFilters({ ...filters, environment: e.target.value as TargetEnvironment || undefined, page: 1 })}
          >
            <option value="">All Environments</option>
            {TARGET_ENVIRONMENT_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
        <DataTable data={applications} columns={columns} loading={loading} />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>
              Prev
            </button>
            <span>Page {filters.page} of {totalPages}</span>
            <button className="page-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>
              Next
            </button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingApp ? 'Edit Application' : 'Create Application'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Owner</label>
                <input className="form-input" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Environment</label>
                <select className="form-select" value={form.target_environment} onChange={(e) => setForm({ ...form, target_environment: e.target.value as TargetEnvironment })}>
                  {TARGET_ENVIRONMENT_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}>
                  <option value={1}>1 - Critical</option>
                  <option value={2}>2 - High</option>
                  <option value={3}>3 - Medium</option>
                  <option value={4}>4 - Low</option>
                  <option value={5}>5 - Lowest</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={form.wave_id || ''} onChange={(e) => setForm({ ...form, wave_id: e.target.value || null })}>
                  <option value="">No wave assigned</option>
                  {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <input className="form-input" value={form.dependencies || ''} onChange={(e) => setForm({ ...form, dependencies: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingApp ? handleUpdate : handleCreate} disabled={submitting || !form.name || !form.owner}>
                {submitting ? 'Saving...' : editingApp ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}