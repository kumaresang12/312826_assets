import { useState, useEffect } from 'react';
import { get_dashboards, create_dashboard, update_dashboard, delete_dashboard } from '../api-client';
import type { Dashboard, DashboardCreate, DashboardUpdate, DashboardListParams, DashboardType, DashboardStatus } from '../types';
import { DASHBOARD_TYPE_OPTIONS, DASHBOARD_STATUS_OPTIONS } from '../types';
import DataTable, { type Column } from '../components/DataTable';

export default function DashboardsPage() {
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingDashboard, setEditingDashboard] = useState<Dashboard | null>(null);
  const [form, setForm] = useState<DashboardCreate>({
    name: '',
    description: null,
    type: 'supply_chain',
    region: '',
    config: null
  });
  const [filters, setFilters] = useState<DashboardListParams>({});
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_dashboards(filters);
      setDashboards(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newDashboard = await create_dashboard(form);
      setDashboards([...dashboards, newDashboard]);
      setShowModal(false);
      setForm({
        name: '',
        description: null,
        type: 'supply_chain',
        region: '',
        config: null
      });
      setToast('Dashboard created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDashboard) return;
    try {
      const updated = await update_dashboard(editingDashboard.id, form as DashboardUpdate);
      setDashboards(dashboards.map(d => d.id === updated.id ? updated : d));
      setShowModal(false);
      setEditingDashboard(null);
      setToast('Dashboard updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this dashboard?')) return;
    try {
      await delete_dashboard(id);
      setDashboards(dashboards.filter(d => d.id !== id));
      setToast('Dashboard deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (dashboard: Dashboard, status: DashboardStatus) => {
    try {
      const updated = await update_dashboard(dashboard.id, { status });
      setDashboards(dashboards.map(d => d.id === updated.id ? updated : d));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingDashboard(null);
    setForm({
      name: '',
      description: null,
      type: 'supply_chain',
      region: '',
      config: null
    });
    setShowModal(true);
  };

  const openEditModal = (dashboard: Dashboard) => {
    setEditingDashboard(dashboard);
    setForm({
      name: dashboard.name,
      description: dashboard.description,
      type: dashboard.type,
      region: dashboard.region,
      config: dashboard.config
    });
    setShowModal(true);
  };

  const columns: Column<Dashboard>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value) => <strong>{String(value)}</strong>
    },
    {
      key: 'type',
      header: 'Type',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    {
      key: 'region',
      header: 'Region'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select 
          value={String(value)} 
          onChange={(e) => handleStatusChange(row, e.target.value as DashboardStatus)}
          className="form-select"
          style={{ minWidth: '120px' }}
        >
          {DASHBOARD_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'last_updated_by',
      header: 'Updated By',
      render: (value) => value ? String(value) : <span className="text-muted">—</span>
    },
    {
      key: 'updated_at',
      header: 'Updated',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button 
            onClick={() => openEditModal(row)}
            className="btn btn-sm"
            title="Edit"
          >
            ✏️
          </button>
          <button 
            onClick={() => handleDelete(row.id)}
            className="btn btn-sm"
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboards</h1>
        <p className="page-subtitle">Manage your SAP monitoring dashboards</p>
      </div>

      <div className="filters-section">
        <div 
          className="filters-header"
          onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}
        >
          <h3>Filters</h3>
          <span>{openSections.filters ? '▼' : '▶'}</span>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="filters-grid">
              <div className="form-group">
                <label className="form-label">Type</label>
                <select 
                  className="form-select"
                  value={filters.type || ''}
                  onChange={(e) => setFilters({ ...filters, type: e.target.value as DashboardType || undefined })}
                >
                  <option value="">All Types</option>
                  {DASHBOARD_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Region</label>
                <input 
                  type="text"
                  className="form-input"
                  value={filters.region || ''}
                  onChange={(e) => setFilters({ ...filters, region: e.target.value || undefined })}
                  placeholder="Filter by region..."
                />
              </div>
            </div>
            <div className="filters-actions">
              <button onClick={() => setFilters({})} className="btn">
                Clear Filters
              </button>
              <button onClick={() => window.location.reload()} className="btn">
                🔄 Refresh
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Dashboards</h2>
          <button onClick={openCreateModal} className="btn btn-primary">
            + Add Dashboard
          </button>
        </div>
        
        <DataTable 
          data={dashboards}
          columns={columns}
          loading={loading}
          emptyMessage="No dashboards found. Create your first dashboard to get started."
        />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingDashboard ? 'Edit Dashboard' : 'Create Dashboard'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={editingDashboard ? handleEdit : handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea 
                      className="form-textarea"
                      value={form.description || ''}
                      onChange={(e) => setForm({ ...form, description: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type *</label>
                    <select 
                      className="form-select"
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value as DashboardType })}
                      required
                    >
                      {DASHBOARD_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Region *</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={form.region}
                      onChange={(e) => setForm({ ...form, region: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Configuration (JSON)</label>
                    <textarea 
                      className="form-textarea"
                      value={form.config ? JSON.stringify(form.config, null, 2) : '{}'}
                      onChange={(e) => {
                        try {
                          const config = JSON.parse(e.target.value);
                          setForm({ ...form, config });
                        } catch {
                          // Invalid JSON, keep the string value
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingDashboard ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}