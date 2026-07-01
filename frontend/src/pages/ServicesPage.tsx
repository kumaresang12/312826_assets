import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_services, create_service, update_service, delete_service } from '../api-client';
import type { ServiceResponse, ServiceCreate, ServiceUpdate, ServiceListParams, ServiceStatus } from '../types';
import { SERVICE_STATUS_OPTIONS } from '../types';

const statusPillClass: Record<ServiceStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  deployed: 'pill-green',
  rolled_back: 'pill-red'
};

export default function ServicesPage() {
  const navigate = useNavigate();
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ServiceListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<ServiceResponse | null>(null);
  const [createForm, setCreateForm] = useState<ServiceCreate>({ name: '', target_latency_ms: 100 });
  const [editForm, setEditForm] = useState<ServiceUpdate>({});
  const [saving, setSaving] = useState(false);

  const loadData = async (params: ServiceListParams) => {
    setLoading(true);
    try {
      const res = await list_services(params);
      setServices(res.items);
      setError(null);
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
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
    }, 300));
  };

  const handleStatusFilter = (value: string) => {
    setFilters(prev => ({ ...prev, status: (value || undefined) as ServiceStatus | undefined }));
  };

  const handleCreate = async () => {
    if (!createForm.name || !createForm.target_latency_ms) return;
    setSaving(true);
    try {
      await create_service(createForm);
      setShowCreate(false);
      setCreateForm({ name: '', target_latency_ms: 100 });
      setToast('Service created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_service(editItem.id, editForm);
      setEditItem(null);
      setToast('Service updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this service?')) return;
    try {
      await delete_service(id);
      setToast('Service deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (item: ServiceResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description || '',
      target_latency_ms: item.target_latency_ms,
      status: item.status,
      repository_url: item.repository_url || '',
      owner: item.owner || ''
    });
  };

  const columns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${statusPillClass[val as ServiceStatus]}`}>{String(val).replace('_', ' ')}</span>
    },
    { key: 'target_latency_ms', header: 'Target Latency', render: (val) => `${val} ms` },
    { key: 'owner', header: 'Owner', render: (val) => val || '—' },
    {
      key: 'created_at',
      header: 'Created',
      render: (val) => new Date(val as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Services</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Service</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          value={searchInput}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select className="filter-select" onChange={e => handleStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {SERVICE_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : (
          <DataTable<ServiceResponse>
            data={services}
            columns={columns}
            onRowClick={(row) => navigate(`/services/${row.id}`)}
          />
        )}
      </div>

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Service</span>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  className="form-input"
                  value={createForm.name}
                  onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description || ''}
                  onChange={e => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Latency (ms)</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.target_latency_ms}
                  onChange={e => setCreateForm({ ...createForm, target_latency_ms: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input
                  className="form-input"
                  value={createForm.repository_url || ''}
                  onChange={e => setCreateForm({ ...createForm, repository_url: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input
                  className="form-input"
                  value={createForm.owner || ''}
                  onChange={e => setCreateForm({ ...createForm, owner: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Saving...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Service</span>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Latency (ms)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editForm.target_latency_ms || ''}
                  onChange={e => setEditForm({ ...editForm, target_latency_ms: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={e => setEditForm({ ...editForm, status: e.target.value as ServiceStatus })}
                >
                  {SERVICE_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input
                  className="form-input"
                  value={editForm.repository_url || ''}
                  onChange={e => setEditForm({ ...editForm, repository_url: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input
                  className="form-input"
                  value={editForm.owner || ''}
                  onChange={e => setEditForm({ ...editForm, owner: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>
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