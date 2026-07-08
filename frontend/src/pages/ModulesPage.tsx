import React, { useState, useEffect } from 'react';
import { get_modules, create_module, update_module, delete_module } from '../api-client';
import { MODULE_TYPE_OPTIONS, MODULE_STATUS_OPTIONS } from '../types';
import type { Module, ModuleCreateRequest, ModuleUpdateRequest, ModuleListParams } from '../types';
import DataTable from '../components/DataTable';

export default function ModulesPage() {
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ModuleListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [createForm, setCreateForm] = useState<ModuleCreateRequest>({
    name: '',
    type: 'remote',
    status: 'configured',
    remote_entry: '',
    version: '',
    exposed_modules: [],
    shared_dependencies: {},
    health_check_url: '',
  });
  const [editForm, setEditForm] = useState<ModuleUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [healthChecking, setHealthChecking] = useState<string | null>(null);

  const loadModules = async (params: ModuleListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_modules(params);
      setModules(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModules(filters);
  }, [filters]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newModule = await create_module(createForm);
      setModules([...modules, newModule]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        type: 'remote',
        status: 'configured',
        remote_entry: '',
        version: '',
        exposed_modules: [],
        shared_dependencies: {},
        health_check_url: '',
      });
      setToast('Module created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModule) return;
    try {
      const updatedModule = await update_module(editingModule.id, editForm);
      setModules(modules.map(m => m.id === updatedModule.id ? updatedModule : m));
      setEditingModule(null);
      setEditForm({});
      setToast('Module updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setModules(modules.filter(m => m.id !== id));
      setToast('Module deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleStatusUpdate = async (module: Module, newStatus: string) => {
    setUpdating(module.id);
    try {
      const updatedModule = await update_module(module.id, { status: newStatus as any });
      setModules(modules.map(m => m.id === updatedModule.id ? updatedModule : m));
      setToast('Status updated');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const handleHealthCheck = async (module: Module) => {
    if (!module.health_check_url) return;
    setHealthChecking(module.id);
    try {
      const response = await fetch(module.health_check_url);
      const success = response.ok;
      setToast(success ? 'Health check passed' : 'Health check failed');
    } catch (error) {
      setToast('Health check failed');
    } finally {
      setHealthChecking(null);
    }
  };

  const columns = [
    {
      key: 'name' as keyof Module,
      header: 'Name',
    },
    {
      key: 'type' as keyof Module,
      header: 'Type',
      render: (value: any) => (
        <span className={`status-pill type-${value}`}>{value}</span>
      ),
    },
    {
      key: 'status' as keyof Module,
      header: 'Status',
      render: (value: any, row: Module) => (
        <select
          value={value}
          onChange={(e) => handleStatusUpdate(row, e.target.value)}
          className="select"
          disabled={updating === row.id}
          style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
        >
          {MODULE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      ),
    },
    {
      key: 'version' as keyof Module,
      header: 'Version',
    },
    {
      key: 'remote_entry' as keyof Module,
      header: 'Remote Entry',
      render: (value: any) => (
        <span style={{ fontSize: '0.75rem', color: '#6b7280', wordBreak: 'break-all' }}>
          {String(value).length > 40 ? `${String(value).substring(0, 40)}...` : value}
        </span>
      ),
    },
    {
      key: 'health_check_url' as keyof Module,
      header: 'Health',
      render: (value: any, row: Module) => (
        value ? (
          <button
            onClick={() => handleHealthCheck(row)}
            className="btn-icon"
            disabled={healthChecking === row.id}
            title="Check health"
          >
            {healthChecking === row.id ? '⏳' : '🏥'}
          </button>
        ) : '-'
      ),
    },
    {
      key: 'id' as keyof Module,
      header: 'Actions',
      render: (value: any, row: Module) => (
        <div className="actions">
          <button
            onClick={() => {
              setEditingModule(row);
              setEditForm({
                name: row.name,
                status: row.status,
                remote_entry: row.remote_entry,
                version: row.version,
                exposed_modules: row.exposed_modules,
                shared_dependencies: row.shared_dependencies,
                health_check_url: row.health_check_url,
                rollback_version: row.rollback_version,
              });
            }}
            className="btn-icon"
            title="Edit"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="btn-icon btn-danger"
            title="Delete"
          >
            🗑️
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') || toast.includes('passed') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <h2>Module Federation</h2>
        <button onClick={() => setShowCreateModal(true)} className="btn">
          + Add Module
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {MODULE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="select"
            value={filters.type || ''}
            onChange={(e) => setFilters({ ...filters, type: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {MODULE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <button onClick={() => loadModules(filters)} className="btn-icon" title="Refresh">
          🔄
        </button>
      </div>

      <DataTable
        data={modules}
        columns={columns}
        loading={loading}
        emptyMessage="No modules found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Configure Module</h3>
              <button onClick={() => setShowCreateModal(false)} className="btn-icon">✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    required
                    maxLength={100}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select
                    className="select"
                    value={createForm.type}
                    onChange={(e) => setCreateForm({ ...createForm, type: e.target.value as any })}
                    required
                  >
                    {MODULE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select
                    className="select"
                    value={createForm.status}
                    onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                    required
                  >
                    {MODULE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Remote Entry URL</label>
                  <input
                    type="url"
                    className="input"
                    value={createForm.remote_entry}
                    onChange={(e) => setCreateForm({ ...createForm, remote_entry: e.target.value })}
                    required
                    maxLength={500}
                    placeholder="https://example.com/remoteEntry.js"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Version</label>
                  <input
                    type="text"
                    className="input"
                    value={createForm.version}
                    onChange={(e) => setCreateForm({ ...createForm, version: e.target.value })}
                    required
                    maxLength={20}
                    placeholder="1.0.0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Exposed Modules (JSON)</label>
                  <textarea
                    className="textarea"
                    value={JSON.stringify(createForm.exposed_modules)}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        setCreateForm({ ...createForm, exposed_modules: parsed });
                      } catch {
                        // Invalid JSON, ignore
                      }
                    }}
                    placeholder='["./Button", "./Modal"]'
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Shared Dependencies (JSON)</label>
                  <textarea
                    className="textarea"
                    value={JSON.stringify(createForm.shared_dependencies)}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        setCreateForm({ ...createForm, shared_dependencies: parsed });
                      } catch {
                        // Invalid JSON, ignore
                      }
                    }}
                    placeholder='{"react": "^18.0.0", "react-dom": "^18.0.0"}'
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Health Check URL</label>
                  <input
                    type="url"
                    className="input"
                    value={createForm.health_check_url || ''}
                    onChange={(e) => setCreateForm({ ...createForm, health_check_url: e.target.value })}
                    maxLength={500}
                    placeholder="https://example.com/health"
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Configure Module
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingModule && (
        <div className="modal-overlay" onClick={() => setEditingModule(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Module</h3>
              <button onClick={() => setEditingModule(null)} className="btn-icon">✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    maxLength={100}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    <option value="">Keep current</option>
                    {MODULE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Remote Entry URL</label>
                  <input
                    type="url"
                    className="input"
                    value={editForm.remote_entry || ''}
                    onChange={(e) => setEditForm({ ...editForm, remote_entry: e.target.value })}
                    maxLength={500}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Version</label>
                  <input
                    type="text"
                    className="input"
                    value={editForm.version || ''}
                    onChange={(e) => setEditForm({ ...editForm, version: e.target.value })}
                    maxLength={20}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Exposed Modules (JSON)</label>
                  <textarea
                    className="textarea"
                    value={JSON.stringify(editForm.exposed_modules || [])}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        setEditForm({ ...editForm, exposed_modules: parsed });
                      } catch {
                        // Invalid JSON, ignore
                      }
                    }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Shared Dependencies (JSON)</label>
                  <textarea
                    className="textarea"
                    value={JSON.stringify(editForm.shared_dependencies || {})}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        setEditForm({ ...editForm, shared_dependencies: parsed });
                      } catch {
                        // Invalid JSON, ignore
                      }
                    }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Health Check URL</label>
                  <input
                    type="url"
                    className="input"
                    value={editForm.health_check_url || ''}
                    onChange={(e) => setEditForm({ ...editForm, health_check_url: e.target.value })}
                    maxLength={500}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Rollback Version</label>
                  <input
                    type="text"
                    className="input"
                    value={editForm.rollback_version || ''}
                    onChange={(e) => setEditForm({ ...editForm, rollback_version: e.target.value })}
                    maxLength={20}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setEditingModule(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Update Module
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}