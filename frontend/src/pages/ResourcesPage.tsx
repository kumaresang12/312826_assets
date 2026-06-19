import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_resources, create_resource, update_resource, delete_resource } from '../api-client';
import type { ResourceResponse, ResourceCreate, ResourceUpdate, ResourceListParams, ResourceType, ResourceStatus } from '../types';
import { RESOURCE_TYPE_OPTIONS, RESOURCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<ResourceStatus, string> = {
  provisioning: 'pill-blue',
  active: 'pill-green',
  failed: 'pill-red',
  decommissioned: 'pill-gray'
};
export default function ResourcesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [resources, setResources] = useState<ResourceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ResourceListParams>({
    search: '',
    resource_type: (searchParams.get('resource_type') as ResourceType) || undefined,
    status: (searchParams.get('status') as ResourceStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ResourceResponse | null>(null);
  const [formData, setFormData] = useState<ResourceCreate>({
    name: '',
    resource_type: 'compute',
    region: '',
    configuration: {},
    tags: null,
    description: null
  });
  const [configText, setConfigText] = useState('{}');
  const [tagsText, setTagsText] = useState('{}');
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const fetchData = async (params: ResourceListParams) => {
    setLoading(true);
    try {
      const data = await list_resources(params);
      setResources(data.items);
      setTotal(data.total);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setFormData({ name: '', resource_type: 'compute', region: '', configuration: {}, tags: null, description: null });
    setConfigText('{}');
    setTagsText('{}');
    setShowModal(true);
  };
  const openEdit = (item: ResourceResponse) => {
    setEditItem(item);
    setFormData({
      name: item.name,
      resource_type: item.resource_type,
      region: item.region,
      configuration: item.configuration,
      tags: item.tags,
      description: item.description
    });
    setConfigText(JSON.stringify(item.configuration, null, 2));
    setTagsText(item.tags ? JSON.stringify(item.tags, null, 2) : '{}');
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      let config: Record<string, unknown>;
      let tags: Record<string, string> | null = null;
      try { config = JSON.parse(configText); } catch { setToast('Invalid configuration JSON'); setSubmitting(false); return; }
      try { tags = tagsText.trim() ? JSON.parse(tagsText) : null; } catch { setToast('Invalid tags JSON'); setSubmitting(false); return; }
      if (editItem) {
        const updateData: ResourceUpdate = {
          name: formData.name,
          configuration: config,
          tags,
          description: formData.description || null,
          status: formData.resource_type as unknown as ResourceStatus
        };
        await update_resource(editItem.id, updateData);
        setToast('Resource updated');
      } else {
        await create_resource({ ...formData, configuration: config, tags });
        setToast('Resource created');
      }
      setShowModal(false);
      fetchData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this resource?')) return;
    try {
      await delete_resource(id);
      setToast('Resource deleted');
      fetchData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ResourceResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'resource_type', header: 'Type', render: v => <span className="pill pill-blue">{String(v)}</span> },
    { key: 'region', header: 'Region' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as ResourceStatus]}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="icon-btn edit" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Resources</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Resource</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.resource_type || ''} onChange={e => setFilters(f => ({ ...f, resource_type: e.target.value as ResourceType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {RESOURCE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ResourceStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {RESOURCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={resources} columns={columns} keyField="id" onRowClick={row => navigate(`/resources/${row.id}`)} />
          <div className="pagination">
            <span className="pagination-info">Showing {resources.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={resources.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Resource' : 'Create Resource'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} />
              </div>
              {!editItem && (
                <>
                  <div className="form-group">
                    <label className="form-label required">Type</label>
                    <select className="form-control" value={formData.resource_type} onChange={e => setFormData(f => ({ ...f, resource_type: e.target.value as ResourceType }))}>
                      {RESOURCE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Region</label>
                    <input className="form-control" value={formData.region} onChange={e => setFormData(f => ({ ...f, region: e.target.value }))} />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label required">Configuration (JSON)</label>
                <textarea className="form-control" value={configText} onChange={e => setConfigText(e.target.value)} rows={4} />
              </div>
              <div className="form-group">
                <label className="form-label">Tags (JSON)</label>
                <textarea className="form-control" value={tagsText} onChange={e => setTagsText(e.target.value)} rows={3} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value || null }))} />
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-control" value={(formData as ResourceUpdate).status || editItem.status} onChange={e => setFormData(f => ({ ...f, status: e.target.value as ResourceStatus } as ResourceCreate))}>
                    {RESOURCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}