import { useState, useEffect } from 'react'
import { get_sap_systems, create_sap_system, update_sap_system, delete_sap_system } from '../api-client'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import type { SapSystemResponse, SapSystemCreate, SapSystemUpdate, SapSystemListParams } from '../types'
import { SYSTEM_TYPE_OPTIONS, SYSTEM_STATUS_OPTIONS } from '../types'

export default function SapSystemsPage() {
  const [systems, setSystems] = useState<SapSystemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingSystem, setEditingSystem] = useState<SapSystemResponse | null>(null);
  const [filters, setFilters] = useState<SapSystemListParams>({
    page: 1,
    page_size: 20
  });
  const [openSections, setOpenSections] = useState({ filters: true });
  const [createForm, setCreateForm] = useState<SapSystemCreate>({
    name: '',
    system_id: '',
    system_type: 'S4HANA',
    host: '',
    port: 3300,
    client: '',
    description: ''
  });
  const [editForm, setEditForm] = useState<SapSystemUpdate>({});

  const loadSystems = async (params: SapSystemListParams) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_sap_systems(params);
      setSystems(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSystems(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newSystem = await create_sap_system(createForm);
      setSystems(prev => [newSystem, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        system_id: '',
        system_type: 'S4HANA',
        host: '',
        port: 3300,
        client: '',
        description: ''
      });
      setToast('SAP system registered successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSystem) return;
    try {
      const updated = await update_sap_system(editingSystem.id, editForm);
      setSystems(prev => prev.map(sys => sys.id === updated.id ? updated : sys));
      setShowEditModal(false);
      setEditingSystem(null);
      setEditForm({});
      setToast('SAP system updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (system: SapSystemResponse) => {
    if (!window.confirm(`Are you sure you want to delete system "${system.name}"?`)) {
      return;
    }
    try {
      await delete_sap_system(system.id);
      setSystems(prev => prev.filter(sys => sys.id !== system.id));
      setToast('SAP system deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusUpdate = async (systemId: string, status: 'active' | 'inactive' | 'maintenance') => {
    try {
      const updated = await update_sap_system(systemId, { status });
      setSystems(prev => prev.map(sys => sys.id === updated.id ? updated : sys));
      setToast('System status updated');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (system: SapSystemResponse) => {
    setEditingSystem(system);
    setEditForm({
      name: system.name,
      status: system.status,
      host: system.host,
      port: system.port,
      description: system.description || ''
    });
    setShowEditModal(true);
  };

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return 'Never';
    return new Date(dateStr).toLocaleString();
  };

  const columns: Column<SapSystemResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'system_id', header: 'System ID' },
    { key: 'system_type', header: 'Type' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className="form-select"
          value={String(value)}
          onChange={(e) => {
            const newStatus = e.target.value as 'active' | 'inactive' | 'maintenance';
            if (newStatus !== value) {
              handleStatusUpdate(row.id, newStatus);
            }
          }}
        >
          {SYSTEM_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'host', 
      header: 'Host',
      render: (value, row) => `${String(value)}:${row.port || 3300}`
    },
    { key: 'client', header: 'Client' },
    {
      key: 'last_heartbeat',
      header: 'Last Heartbeat',
      render: (value, row) => formatDate(row.last_heartbeat)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">SAP Systems</h1>
        <p className="page-subtitle">Monitor and manage registered SAP systems</p>
      </div>

      <div className="filters-section">
        <div className="filters-header" onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}>
          <span className={`chevron ${openSections.filters ? 'open' : ''}`}>▶</span>
          <h3 className="filters-title">Filters</h3>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="form-group">
              <label className="form-label">System Type</label>
              <select 
                multiple 
                className="form-select"
                value={filters.system_type || []}
                onChange={(e) => {
                  const values = Array.from(e.target.selectedOptions, option => option.value);
                  setFilters(prev => ({ ...prev, system_type: values as any }));
                }}
              >
                {SYSTEM_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select 
                multiple 
                className="form-select"
                value={filters.status || []}
                onChange={(e) => {
                  const values = Array.from(e.target.selectedOptions, option => option.value);
                  setFilters(prev => ({ ...prev, status: values as any }));
                }}
              >
                {SYSTEM_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">SAP Systems</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Register System
          </button>
        </div>
        <DataTable
          data={systems}
          columns={columns}
          loading={loading}
          emptyMessage="No SAP systems found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Register New SAP System</h3>
            </div>
            <form className="modal-content" onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">System ID *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.system_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, system_id: e.target.value }))}
                  maxLength={10}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">System Type *</label>
                <select
                  className="form-select"
                  value={createForm.system_type}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, system_type: e.target.value as any }))}
                  required
                >
                  {SYSTEM_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Host *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.host}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, host: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Port</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.port || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, port: Number(e.target.value) || undefined }))}
                  min={1}
                  max={65535}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Client *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.client}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, client: e.target.value }))}
                  maxLength={10}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  maxLength={500}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Register System
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingSystem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit SAP System</h3>
            </div>
            <form className="modal-content" onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  {SYSTEM_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Host</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.host || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, host: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Port</label>
                <input
                  type="number"
                  className="form-input"
                  value={editForm.port || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, port: Number(e.target.value) || undefined }))}
                  min={1}
                  max={65535}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                  maxLength={500}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update System
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {error && (
        <div className="toast error">
          {error}
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
        </div>
      )}
    </div>
  );
}