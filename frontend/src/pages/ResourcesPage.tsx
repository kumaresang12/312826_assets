import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_resources, create_resource, update_resource, delete_resource } from '../api-client';
import type { ResourceResponse, ResourceCreate, ResourceUpdate, ResourceListParams, ResourceType, ResourceStatus, Environment } from '../types';
import { RESOURCE_TYPE_OPTIONS, RESOURCE_STATUS_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ResourcesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [resources, setResources] = useState<ResourceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ResourceListParams>({
    search: '',
    resource_type: (searchParams.get('resource_type') as ResourceType) || undefined,
    status: (searchParams.get('status') as ResourceStatus) || undefined,
    environment: undefined,
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ResourceResponse | null>(null);
  const [form, setForm] = useState<ResourceCreate>({
    name: '',
    resource_type: 'network',
    environment: 'development',
    description: '',
    configuration: {},
    tags: []
  });
  const [configJson, setConfigJson] = useState('{}');
  const [tagsInput, setTagsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_resources(filters);
      setResources(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', resource_type: 'network', environment: 'development', description: '', configuration: {}, tags: [] });
    setConfigJson('{}');
    setTagsInput('');
    setModalOpen(true);
  };
  const openEditModal = (item: ResourceResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      resource_type: item.resource_type,
      environment: item.environment,
      description: item.description || '',
      configuration: item.configuration,
      tags: item.tags
    });
    setConfigJson(JSON.stringify(item.configuration, null, 2));
    setTagsInput(item.tags?.join(', ') || '');
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      let config: Record<string, unknown>;
      try {
        config = JSON.parse(configJson);
      } catch {
        showToast('Invalid JSON in configuration');
        setSubmitting(false);
        return;
      }
      const tags = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
      if (editItem) {
        const updateData: ResourceUpdate = {
          name: form.name,
          description: form.description,
          configuration: config,
          tags
        };
        await update_resource(editItem.id, updateData);
        showToast('Resource updated');
      } else {
        const createData: ResourceCreate = {
          name: form.name,
          resource_type: form.resource_type,
          environment: form.environment,
          description: form.description,
          configuration: config,
          tags
        };
        await create_resource(createData);
        showToast('Resource created');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this resource?')) return;
    try {
      await delete_resource(id);
      showToast('Resource deleted');
      loadData();
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const getStatusClass = (status: string) => `status-badge status-${status}`;
  const columns: Column<ResourceResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'resource_type', header: 'Type', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'environment', header: 'Environment', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusClass(String(v))}>{String(v)}</span> },
    { key: 'tags', header: 'Tags', render: (v) => (v as string[])?.map(t => <span key={t} className="tag">{t}</span>) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-row" onClick={e => e.stopPropagation()}>
          <button className="btn btn-icon btn-sm" onClick={() => navigate(`/resources/${row.id}`)} title="View">👁️</button>
          <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Resources</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Resource</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          value={filters.search || ''}
          onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          className="filter-select"
          value={filters.resource_type || ''}
          onChange={e => setFilters({ ...filters, resource_type: (e.target.value as ResourceType) || undefined, page: 1 })}
        >
          <option value="">All Types</option>
          {RESOURCE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters({ ...filters, status: (e.target.value as ResourceStatus) || undefined, page: 1 })}
        >
          <option value="">All Statuses</option>
          {RESOURCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.environment || ''}
          onChange={e => setFilters({ ...filters, environment: (e.target.value as Environment) || undefined, page: 1 })}
        >
          <option value="">All Environments</option>
          {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading resources...</div>
        ) : (
          <>
            <DataTable data={resources} columns={columns} />
            <div className="pagination">
              <div className="pagination-info">Showing {resources.length} of {total} resources</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={resources.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Resource' : 'Create Resource'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              {!editItem && (
                <>
                  <div className="form-group">
                    <label className="form-label required">Resource Type</label>
                    <select className="form-select" value={form.resource_type} onChange={e => setForm({ ...form, resource_type: e.target.value as ResourceType })}>
                      {RESOURCE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Environment</label>
                    <select className="form-select" value={form.environment} onChange={e => setForm({ ...form, environment: e.target.value as Environment })}>
                      {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Configuration (JSON)</label>
                <textarea className="form-textarea" value={configJson} onChange={e => setConfigJson(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Tags (comma-separated)</label>
                <input className="form-input" value={tagsInput} onChange={e => setTagsInput(e.target.value)} placeholder="tag1, tag2, tag3" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}