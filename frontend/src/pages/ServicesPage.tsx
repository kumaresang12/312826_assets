import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_services, create_service, update_service, delete_service } from '../api-client';
import type { ServiceResponse, ServiceCreate, ServiceUpdate, ServiceListParams, ServiceStatus } from '../types';
import { SERVICE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ServicesPage() {
  const navigate = useNavigate();
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ServiceListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState<ServiceResponse | null>(null);
  const [form, setForm] = useState<ServiceCreate>({ name: '', wave: 1, migration_lead: '' });
  const [editForm, setEditForm] = useState<ServiceUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ServiceListParams) => {
    setLoading(true);
    try {
      const data = await list_services(params);
      setServices(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_service(form);
      setShowModal(false);
      setForm({ name: '', wave: 1, migration_lead: '' });
      setToast('Service created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingService) return;
    setSaving(true);
    try {
      await update_service(editingService.id, editForm);
      setEditingService(null);
      setToast('Service updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (service: ServiceResponse) => {
    if (!window.confirm(`Delete service "${service.name}"?`)) return;
    try {
      await delete_service(service.id);
      setToast('Service deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (service: ServiceResponse) => {
    setEditingService(service);
    setEditForm({
      name: service.name,
      description: service.description,
      wave: service.wave,
      migration_lead: service.migration_lead,
      status: service.status,
      java_repo_url: service.java_repo_url,
      python_repo_url: service.python_repo_url,
      licensing_cost_annual: service.licensing_cost_annual,
      actual_savings_realized: service.actual_savings_realized,
      target_cutover_date: service.target_cutover_date,
      actual_cutover_date: service.actual_cutover_date,
    });
  };
  const getStatusPillClass = (status: ServiceStatus) => {
    const map: Record<ServiceStatus, string> = {
      pending: 'pill-gray',
      in_progress: 'pill-blue',
      parallel_running: 'pill-yellow',
      cutover: 'pill-orange',
      completed: 'pill-green',
      rolled_back: 'pill-red',
    };
    return map[status] || 'pill-gray';
  };
  const formatCurrency = (val?: number) => {
    if (val === undefined || val === null) return '-';
    return '$' + val.toLocaleString();
  };
  const formatDate = (val?: string) => {
    if (!val) return '-';
    return new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const columns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${getStatusPillClass(val as ServiceStatus)}`}>{String(val).replace('_', ' ')}</span>,
    },
    { key: 'migration_lead', header: 'Lead' },
    { key: 'licensing_cost_annual', header: 'Annual Cost', render: (val) => formatCurrency(val as number) },
    { key: 'target_cutover_date', header: 'Target Date', render: (val) => formatDate(val as string) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row)} title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      ),
    },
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
        <h1 className="page-title">Services ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Service</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search services..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value || undefined }))}
        >
          <option value="">All Status</option>
          {SERVICE_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.wave || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, wave: e.target.value ? Number(e.target.value) : undefined }))}
        >
          <option value="">All Waves</option>
          {[1, 2, 3, 4, 5].map((w) => (
            <option key={w} value={w}>Wave {w}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading services...</div>
      ) : (
        <DataTable
          data={services}
          columns={columns}
          keyField="id"
          onRowClick={(row) => navigate(`/services/${row.id}`)}
        />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Service</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave <span className="required">*</span></label>
                <select className="form-select" value={form.wave} onChange={(e) => setForm({ ...form, wave: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Migration Lead <span className="required">*</span></label>
                <input className="form-input" value={form.migration_lead} onChange={(e) => setForm({ ...form, migration_lead: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Java Repo URL</label>
                <input className="form-input" value={form.java_repo_url || ''} onChange={(e) => setForm({ ...form, java_repo_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Python Repo URL</label>
                <input className="form-input" value={form.python_repo_url || ''} onChange={(e) => setForm({ ...form, python_repo_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Annual Licensing Cost</label>
                <input type="number" className="form-input" value={form.licensing_cost_annual || ''} onChange={(e) => setForm({ ...form, licensing_cost_annual: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Cutover Date</label>
                <input type="date" className="form-input" value={form.target_cutover_date || ''} onChange={(e) => setForm({ ...form, target_cutover_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.name || !form.migration_lead}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingService && (
        <div className="modal-overlay" onClick={() => setEditingService(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Service</h3>
              <button className="modal-close" onClick={() => setEditingService(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={editForm.wave || 1} onChange={(e) => setEditForm({ ...editForm, wave: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Migration Lead</label>
                <input className="form-input" value={editForm.migration_lead || ''} onChange={(e) => setEditForm({ ...editForm, migration_lead: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ServiceStatus })}>
                  {SERVICE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Java Repo URL</label>
                <input className="form-input" value={editForm.java_repo_url || ''} onChange={(e) => setEditForm({ ...editForm, java_repo_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Python Repo URL</label>
                <input className="form-input" value={editForm.python_repo_url || ''} onChange={(e) => setEditForm({ ...editForm, python_repo_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Annual Licensing Cost</label>
                <input type="number" className="form-input" value={editForm.licensing_cost_annual || ''} onChange={(e) => setEditForm({ ...editForm, licensing_cost_annual: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Savings Realized</label>
                <input type="number" className="form-input" value={editForm.actual_savings_realized || ''} onChange={(e) => setEditForm({ ...editForm, actual_savings_realized: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Cutover Date</label>
                <input type="date" className="form-input" value={editForm.target_cutover_date || ''} onChange={(e) => setEditForm({ ...editForm, target_cutover_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Cutover Date</label>
                <input type="date" className="form-input" value={editForm.actual_cutover_date || ''} onChange={(e) => setEditForm({ ...editForm, actual_cutover_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingService(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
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