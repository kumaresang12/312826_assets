import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, list_waves, create_application, update_application, delete_application } from '../api-client';
import { APPLICATION_STATUS_OPTIONS, DATABASE_TYPE_OPTIONS, COMPLEXITY_OPTIONS, DEPLOYMENT_TYPE_OPTIONS, TARGET_PLATFORM_OPTIONS } from '../types';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, WaveResponse, ApplicationStatus, DatabaseType, Complexity, DeploymentType, TargetPlatform, ApplicationListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ApplicationListParams>({
    status: searchParams.get('status') || '',
    wave_id: '',
    database_type: '',
    complexity: '',
    search: '',
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({
    app_code: '', name: '', database_type: 'postgresql', data_size_gb: 0, wave_id: '',
    complexity: 'medium', deployment_strategy: 'blue_green', target_platform: 'azure', rto_hours: 4, rpo_minutes: 15
  });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadWaves();
  }, []);
  useEffect(() => {
    loadApplications();
  }, [filters]);
  const loadWaves = async () => {
    try {
      const data = await list_waves();
      setWaves(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const loadApplications = async () => {
    setLoading(true);
    try {
      const params: ApplicationListParams = {};
      if (filters.status) params.status = filters.status;
      if (filters.wave_id) params.wave_id = filters.wave_id;
      if (filters.database_type) params.database_type = filters.database_type;
      if (filters.complexity) params.complexity = filters.complexity;
      if (filters.search) params.search = filters.search;
      params.page = filters.page;
      params.page_size = filters.page_size;
      const data = await list_applications(params);
      setApplications(data.items);
      setTotal(data.total);
      setPage(data.page);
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
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300);
    setSearchDebounce(timeout);
  };
  const openCreate = () => {
    setEditingApp(null);
    setForm({ app_code: '', name: '', database_type: 'postgresql', data_size_gb: 0, wave_id: waves[0]?.id || '', complexity: 'medium', deployment_strategy: 'blue_green', target_platform: 'azure', rto_hours: 4, rpo_minutes: 15 });
    setShowModal(true);
  };
  const openEdit = (app: ApplicationResponse) => {
    setEditingApp(app);
    setForm({
      app_code: app.app_code, name: app.name, description: app.description || '', database_type: app.database_type, data_size_gb: app.data_size_gb,
      wave_id: app.wave_id, complexity: app.complexity, deployment_strategy: app.deployment_strategy, target_platform: app.target_platform,
      rto_hours: app.rto_hours, rpo_minutes: app.rpo_minutes, dependencies: app.dependencies
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingApp) {
        const updateData: ApplicationUpdate = {
          name: form.name, description: form.description, data_size_gb: form.data_size_gb, complexity: form.complexity,
          deployment_strategy: form.deployment_strategy, wave_id: form.wave_id, target_platform: form.target_platform,
          rto_hours: form.rto_hours, rpo_minutes: form.rpo_minutes, dependencies: form.dependencies
        };
        const updated = await update_application(editingApp.id, updateData);
        setApplications(applications.map(a => a.id === updated.id ? updated : a));
        showToast('Application updated successfully', 'success');
      } else {
        const created = await create_application(form);
        setApplications([...applications, created]);
        showToast('Application created successfully', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_application(id);
      setApplications(applications.filter(a => a.id !== id));
      showToast('Application deleted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'app_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'database_type', header: 'Database', render: (v) => <span className={`badge badge-${getDbColor(v as DatabaseType)}`}>{String(v)}</span> },
    { key: 'data_size_gb', header: 'Size (GB)', render: (v) => `${Number(v).toFixed(2)} GB` },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill pill-${getComplexityColor(v as Complexity)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'wave_name', header: 'Wave' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${getAppStatusColor(v as ApplicationStatus)}`}>{String(v).replace('_', ' ')}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Application</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search apps..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="filter-select" value={filters.wave_id} onChange={e => setFilters({ ...filters, wave_id: e.target.value, page: 1 })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value, page: 1 })}>
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Database</label>
          <select className="filter-select" value={filters.database_type} onChange={e => setFilters({ ...filters, database_type: e.target.value, page: 1 })}>
            <option value="">All Databases</option>
            {DATABASE_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select className="filter-select" value={filters.complexity} onChange={e => setFilters({ ...filters, complexity: e.target.value, page: 1 })}>
            <option value="">All Complexities</option>
            {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={applications}
          columns={columns}
          keyField="id"
          loading={loading}
          emptyMessage="No applications found. Create your first application to get started."
          actions={(row) => (
            <>
              <button className="icon-btn" onClick={() => navigate(`/applications/${row.id}`)} title="View">👁️</button>
              <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )}
        />
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const pageNum = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
            if (pageNum > totalPages) return null;
            return (
              <button key={pageNum} className={`pagination-btn ${pageNum === page ? 'active' : ''}`} onClick={() => setFilters({ ...filters, page: pageNum })}>{pageNum}</button>
            );
          })}
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingApp ? 'Edit Application' : 'Create Application'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">App Code</label>
                  <input type="text" className="form-input" value={form.app_code} onChange={e => setForm({ ...form, app_code: e.target.value })} maxLength={20} required disabled={!!editingApp} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={150} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={500} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Database Type</label>
                  <select className="form-select" value={form.database_type} onChange={e => setForm({ ...form, database_type: e.target.value as DatabaseType })} required disabled={!!editingApp}>
                    {DATABASE_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Data Size (GB)</label>
                  <input type="number" className="form-input" value={form.data_size_gb} onChange={e => setForm({ ...form, data_size_gb: Number(e.target.value) })} min={0} step={0.01} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select className="form-select" value={form.wave_id} onChange={e => setForm({ ...form, wave_id: e.target.value })} required>
                    <option value="">Select Wave</option>
                    {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select className="form-select" value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Deployment Strategy</label>
                  <select className="form-select" value={form.deployment_strategy} onChange={e => setForm({ ...form, deployment_strategy: e.target.value as DeploymentType })}>
                    {DEPLOYMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Platform</label>
                  <select className="form-select" value={form.target_platform} onChange={e => setForm({ ...form, target_platform: e.target.value as TargetPlatform })}>
                    {TARGET_PLATFORM_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">RTO (hours)</label>
                  <input type="number" className="form-input" value={form.rto_hours} onChange={e => setForm({ ...form, rto_hours: Number(e.target.value) })} min={1} />
                </div>
                <div className="form-group">
                  <label className="form-label">RPO (minutes)</label>
                  <input type="number" className="form-input" value={form.rpo_minutes} onChange={e => setForm({ ...form, rpo_minutes: Number(e.target.value) })} min={1} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingApp ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
function getAppStatusColor(status: ApplicationStatus): string {
  switch (status) {
    case 'pending': return 'gray';
    case 'migrating': return 'blue';
    case 'validating': return 'yellow';
    case 'completed': return 'green';
    case 'failed': return 'red';
    case 'rolled_back': return 'orange';
    default: return 'gray';
  }
}
function getDbColor(db: DatabaseType): string {
  switch (db) {
    case 'oracle': return 'red';
    case 'postgresql': return 'blue';
    case 'mysql': return 'orange';
    case 'mongodb': return 'green';
    case 'sql_server': return 'purple';
    default: return 'gray';
  }
}
function getComplexityColor(complexity: Complexity): string {
  switch (complexity) {
    case 'low': return 'green';
    case 'medium': return 'yellow';
    case 'high': return 'orange';
    case 'very_high': return 'red';
    default: return 'gray';
  }
}