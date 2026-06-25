import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_services, create_service, update_service, delete_service } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ServiceResponse, ServiceCreate, ServiceUpdate, ServiceListParams, Status, Complexity } from '../types';
import { STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
export default function ServicesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ServiceListParams>({
    search: '',
    status: (searchParams.get('status') as Status) || undefined,
    wave: undefined,
    complexity: undefined,
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingService, setEditingService] = useState<ServiceResponse | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ServiceListParams) => {
    setLoading(true);
    try {
      const data = await list_services(params);
      setServices(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async (data: ServiceCreate) => {
    try {
      await create_service(data);
      setShowCreateModal(false);
      setToast({ message: 'Service created successfully', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleUpdate = async (data: ServiceUpdate) => {
    if (!editingService) return;
    try {
      await update_service(editingService.id, data);
      setShowEditModal(false);
      setEditingService(null);
      setToast({ message: 'Service updated successfully', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;
    try {
      await delete_service(id);
      setToast({ message: 'Service deleted successfully', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const columns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span className="link" onClick={() => navigate(`/services/${row.id}`)}>{row.name}</span> },
    { key: 'wave', header: 'Wave', render: (v) => `Wave ${v}` },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill ${getComplexityPillClass(v as string)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(v as string)}`}>{formatStatus(v as string)}</span> },
    { key: 'parity_score', header: 'Parity', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'test_coverage', header: 'Coverage', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'traffic_percentage', header: 'Traffic', render: (v) => `${v}%` },
    { key: 'owner_name', header: 'Owner', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => { setEditingService(row); setShowEditModal(true); }}>✏️</button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Services</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Service</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search services..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as Status || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{formatStatus(s)}</option>)}
        </select>
        <select className="filter-select" value={filters.wave || ''} onChange={e => setFilters(f => ({ ...f, wave: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
          <option value="">All Waves</option>
          {[1, 2, 3, 4].map(w => <option key={w} value={w}>Wave {w}</option>)}
        </select>
        <select className="filter-select" value={filters.complexity || ''} onChange={e => setFilters(f => ({ ...f, complexity: e.target.value as Complexity || undefined, page: 1 }))}>
          <option value="">All Complexities</option>
          {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={services} columns={columns} keyField="id" />}
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showCreateModal && <CreateServiceModal onClose={() => setShowCreateModal(false)} onSubmit={handleCreate} />}
      {showEditModal && editingService && <EditServiceModal service={editingService} onClose={() => { setShowEditModal(false); setEditingService(null); }} onSubmit={handleUpdate} />}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
function CreateServiceModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (data: ServiceCreate) => void }) {
  const [form, setForm] = useState<ServiceCreate>({ name: '', wave: 1, complexity: 'low', estimated_loc: 0 });
  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit(form);
    setSubmitting(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Add Service</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Wave</label>
              <select className="form-select" value={form.wave} onChange={e => setForm({ ...form, wave: Number(e.target.value) })} required>
                {[1, 2, 3, 4].map(w => <option key={w} value={w}>Wave {w}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Complexity</label>
              <select className="form-select" value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })} required>
                {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Estimated LOC</label>
              <input className="form-input" type="number" min="0" value={form.estimated_loc} onChange={e => setForm({ ...form, estimated_loc: Number(e.target.value) })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Java Repo URL</label>
              <input className="form-input" value={form.java_repo_url || ''} onChange={e => setForm({ ...form, java_repo_url: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Python Repo URL</label>
              <input className="form-input" value={form.python_repo_url || ''} onChange={e => setForm({ ...form, python_repo_url: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Owner Name</label>
              <input className="form-input" value={form.owner_name || ''} onChange={e => setForm({ ...form, owner_name: e.target.value })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function EditServiceModal({ service, onClose, onSubmit }: { service: ServiceResponse; onClose: () => void; onSubmit: (data: ServiceUpdate) => void }) {
  const [form, setForm] = useState<ServiceUpdate>({
    name: service.name,
    description: service.description || '',
    wave: service.wave,
    complexity: service.complexity,
    status: service.status,
    estimated_loc: service.estimated_loc,
    java_repo_url: service.java_repo_url || '',
    python_repo_url: service.python_repo_url || '',
    owner_name: service.owner_name || '',
    parity_score: service.parity_score ?? undefined,
    test_coverage: service.test_coverage ?? undefined,
    traffic_percentage: service.traffic_percentage
  });
  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit(form);
    setSubmitting(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Edit Service</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Wave</label>
              <select className="form-select" value={form.wave} onChange={e => setForm({ ...form, wave: Number(e.target.value) })}>
                {[1, 2, 3, 4].map(w => <option key={w} value={w}>Wave {w}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Complexity</label>
              <select className="form-select" value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as Status })}>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{formatStatus(s)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Estimated LOC</label>
              <input className="form-input" type="number" min="0" value={form.estimated_loc ?? ''} onChange={e => setForm({ ...form, estimated_loc: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Java Repo URL</label>
              <input className="form-input" value={form.java_repo_url || ''} onChange={e => setForm({ ...form, java_repo_url: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Python Repo URL</label>
              <input className="form-input" value={form.python_repo_url || ''} onChange={e => setForm({ ...form, python_repo_url: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Owner Name</label>
              <input className="form-input" value={form.owner_name || ''} onChange={e => setForm({ ...form, owner_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Parity Score (%)</label>
              <input className="form-input" type="number" min="0" max="100" value={form.parity_score ?? ''} onChange={e => setForm({ ...form, parity_score: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Test Coverage (%)</label>
              <input className="form-input" type="number" min="0" max="100" value={form.test_coverage ?? ''} onChange={e => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Traffic Percentage (%)</label>
              <input className="form-input" type="number" min="0" max="100" value={form.traffic_percentage ?? ''} onChange={e => setForm({ ...form, traffic_percentage: Number(e.target.value) })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'not_started': return 'pill-gray';
    case 'in_progress': return 'pill-blue';
    case 'parallel_run': return 'pill-yellow';
    case 'completed': return 'pill-green';
    case 'rollback': return 'pill-red';
    default: return 'pill-gray';
  }
}
function getComplexityPillClass(complexity: string): string {
  switch (complexity) {
    case 'low': return 'pill-green';
    case 'medium': return 'pill-yellow';
    case 'high': return 'pill-red';
    default: return 'pill-gray';
  }
}
function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}