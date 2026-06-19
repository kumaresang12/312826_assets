import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_infrastructure_components, create_infrastructure_component, update_infrastructure_component, delete_infrastructure_component } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { InfrastructureComponentResponse, InfrastructureComponentCreate, InfrastructureComponentUpdate, InfrastructureComponentListParams, ComponentType, ComponentStatus } from '../types';
import { COMPONENT_TYPE_OPTIONS, COMPONENT_STATUS_OPTIONS } from '../types';
export default function InfrastructureComponentsPage() {
  const navigate = useNavigate();
  const [components, setComponents] = useState<InfrastructureComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<InfrastructureComponentListParams>({
    search: '',
    component_type: undefined,
    status: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editComponent, setEditComponent] = useState<InfrastructureComponentResponse | null>(null);
  const [form, setForm] = useState<InfrastructureComponentCreate>({ name: '', component_type: 'compute', aws_service: '', region: 'us-east-1' });
  const [editForm, setEditForm] = useState<InfrastructureComponentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadComponents();
  }, [filters]);
  const loadComponents = async () => {
    setLoading(true);
    try {
      const res = await list_infrastructure_components(filters);
      setComponents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_infrastructure_component(form);
      setShowModal(false);
      setForm({ name: '', component_type: 'compute', aws_service: '', region: 'us-east-1' });
      setToast('Component created');
      loadComponents();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editComponent) return;
    setSubmitting(true);
    try {
      await update_infrastructure_component(editComponent.id, editForm);
      setEditComponent(null);
      setToast('Component updated');
      loadComponents();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_infrastructure_component(id);
      setToast('Component deleted');
      loadComponents();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (comp: InfrastructureComponentResponse, status: ComponentStatus) => {
    try {
      await update_infrastructure_component(comp.id, { status });
      setToast('Status updated');
      loadComponents();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (comp: InfrastructureComponentResponse) => {
    setEditComponent(comp);
    setEditForm({
      name: comp.name,
      component_type: comp.component_type,
      aws_service: comp.aws_service,
      status: comp.status,
      configuration: comp.configuration,
      region: comp.region,
      availability_zones: comp.availability_zones,
      monthly_cost: comp.monthly_cost,
      resource_arn: comp.resource_arn
    });
  };
  const getStatusPill = (status: ComponentStatus) => {
    const colors: Record<ComponentStatus, string> = { planned: 'pill-gray', provisioning: 'pill-blue', active: 'pill-green', degraded: 'pill-yellow', decommissioned: 'pill-gray' };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };
  const getTypePill = (type: ComponentType) => {
    const colors: Record<ComponentType, string> = { compute: 'pill-blue', database: 'pill-purple', cache: 'pill-orange', storage: 'pill-teal', network: 'pill-gray', security: 'pill-red' };
    return <span className={`pill ${colors[type]}`}>{type}</span>;
  };
  const formatCurrency = (val?: number) => val !== undefined ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-';
  const columns: Column<InfrastructureComponentResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span className="link" onClick={e => { e.stopPropagation(); navigate(`/infrastructure/${row.id}`); }}>{row.name}</span> },
    { key: 'component_type', header: 'Type', render: (_, row) => getTypePill(row.component_type) },
    { key: 'aws_service', header: 'AWS Service' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div className="inline-dropdown" onClick={e => e.stopPropagation()}>
        <select value={row.status} onChange={e => handleStatusChange(row, e.target.value as ComponentStatus)}>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
    )},
    { key: 'region', header: 'Region', render: (_, row) => row.region || '-' },
    { key: 'monthly_cost', header: 'Monthly Cost', render: (_, row) => formatCurrency(row.monthly_cost) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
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
        <h1 className="page-title">Infrastructure Components</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Component</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Search components..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select value={filters.component_type || ''} onChange={e => setFilters(f => ({ ...f, component_type: e.target.value as ComponentType || undefined, page: 1 }))}>
            <option value="">All</option>
            {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ComponentStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable<InfrastructureComponentResponse> data={components} columns={columns} loading={loading} emptyMessage="No components found." />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {components.length} of {total} components</div>
            <div className="pagination-controls">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Component</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="form-input" value={form.component_type} onChange={e => setForm(f => ({ ...f, component_type: e.target.value as ComponentType }))}>
                  {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">AWS Service</label>
                <input className="form-input" value={form.aws_service} onChange={e => setForm(f => ({ ...f, aws_service: e.target.value }))} placeholder="e.g., EC2, RDS, S3" />
              </div>
              <div className="form-group">
                <label className="form-label">Configuration</label>
                <textarea className="form-input" rows={3} value={form.configuration || ''} onChange={e => setForm(f => ({ ...f, configuration: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Region</label>
                <input className="form-input" value={form.region || ''} onChange={e => setForm(f => ({ ...f, region: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Availability Zones</label>
                <input className="form-input" value={form.availability_zones || ''} onChange={e => setForm(f => ({ ...f, availability_zones: e.target.value }))} placeholder="e.g., us-east-1a, us-east-1b" />
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Cost ($)</label>
                <input type="number" className="form-input" min="0" step="0.01" value={form.monthly_cost ?? ''} onChange={e => setForm(f => ({ ...f, monthly_cost: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name || !form.aws_service}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editComponent && (
        <div className="modal-overlay" onClick={() => setEditComponent(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setEditComponent(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="form-input" value={editForm.component_type || ''} onChange={e => setEditForm(f => ({ ...f, component_type: e.target.value as ComponentType }))}>
                  {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">AWS Service</label>
                <input className="form-input" value={editForm.aws_service || ''} onChange={e => setEditForm(f => ({ ...f, aws_service: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ComponentStatus }))}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Configuration</label>
                <textarea className="form-input" rows={3} value={editForm.configuration || ''} onChange={e => setEditForm(f => ({ ...f, configuration: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Region</label>
                <input className="form-input" value={editForm.region || ''} onChange={e => setEditForm(f => ({ ...f, region: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Availability Zones</label>
                <input className="form-input" value={editForm.availability_zones || ''} onChange={e => setEditForm(f => ({ ...f, availability_zones: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Cost ($)</label>
                <input type="number" className="form-input" min="0" step="0.01" value={editForm.monthly_cost ?? ''} onChange={e => setEditForm(f => ({ ...f, monthly_cost: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Resource ARN</label>
                <input className="form-input" value={editForm.resource_arn || ''} onChange={e => setEditForm(f => ({ ...f, resource_arn: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditComponent(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}