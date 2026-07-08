import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_hubs, create_hub, update_hub } from '../api-client';
import type { HubResponse, HubRequest, HubListParams } from '../types';
import { HUB_CITY_OPTIONS, HUB_STATUS_OPTIONS } from '../types';

export default function HubsPage() {
  const navigate = useNavigate();
  const [hubs, setHubs] = useState<HubResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingHub, setEditingHub] = useState<HubResponse | null>(null);
  const [form, setForm] = useState<HubRequest>({
    name: '',
    city: 'bangalore',
    address: '',
    daily_capacity: 100,
    area_sqft: 1000,
    status: 'active',
  });
  const [filters, setFilters] = useState<HubListParams>({});

  const loadHubs = async (params: HubListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_hubs(params);
      setHubs(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHubs(filters);
  }, [filters]);

  const handleCreate = async () => {
    try {
      const created = await create_hub(form);
      setHubs([...hubs, created]);
      setShowCreateModal(false);
      setForm({
        name: '',
        city: 'bangalore',
        address: '',
        daily_capacity: 100,
        area_sqft: 1000,
        status: 'active',
      });
      setToast('Hub created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!editingHub) return;
    try {
      const updated = await update_hub(editingHub.id, form);
      setHubs(hubs.map(h => h.id === updated.id ? updated : h));
      setEditingHub(null);
      setToast('Hub updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleQuickUpdate = async (id: string, field: keyof HubRequest, value: any) => {
    const hub = hubs.find(h => h.id === id);
    if (!hub) return;
    try {
      const updated = await update_hub(id, { ...hub, [field]: value });
      setHubs(hubs.map(h => h.id === updated.id ? updated : h));
      setToast('Hub updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (hub: HubResponse) => {
    setEditingHub(hub);
    setForm({
      name: hub.name,
      city: hub.city,
      address: hub.address,
      daily_capacity: hub.daily_capacity,
      area_sqft: hub.area_sqft || 1000,
      status: hub.status,
    });
  };

  const StatusPill = ({ status, id }: { status: HubStatus; id: string }) => {
    const [isOpen, setIsOpen] = useState(false);
    const getStatusClass = (s: string) => {
      switch (s) {
        case 'active': return 'badge-success';
        case 'inactive': return 'badge-secondary';
        case 'maintenance': return 'badge-warning';
        default: return 'badge-secondary';
      }
    };

    return (
      <div style={{ position: 'relative' }}>
        <span className={`badge ${getStatusClass(status)}`} onClick={() => setIsOpen(!isOpen)} style={{ cursor: 'pointer' }}>
          {status}
        </span>
        {isOpen && (
          <div style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            background: 'white',
            border: '1px solid var(--color-gray-200)',
            borderRadius: 'var(--border-radius)',
            boxShadow: 'var(--shadow-md)',
            zIndex: 10,
            minWidth: '120px'
          }}>
            {HUB_STATUS_OPTIONS.map(option => (
              <div
                key={option}
                onClick={() => {
                  handleQuickUpdate(id, 'status', option);
                  setIsOpen(false);
                }}
                style={{
                  padding: '0.5rem',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--color-gray-100)',
                  fontSize: '0.875rem'
                }}
              >
                {option}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const UtilizationBar = ({ percent }: { percent: number }) => {
    const getColorClass = (p: number) => {
      if (p < 70) return '';
      if (p < 90) return 'warning';
      return 'error';
    };

    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div 
            className={`progress-fill ${getColorClass(percent)}`}
            style={{ width: `${Math.min(percent, 100)}%` }}
          />
        </div>
        <span style={{ fontSize: '0.875rem', color: 'var(--color-gray-600)' }}>
          {percent.toFixed(1)}%
        </span>
      </div>
    );
  };

  const getCityBadge = (city: string) => {
    let className = 'badge-info';
    switch (city) {
      case 'bangalore': className = 'badge-success'; break;
      case 'mumbai': className = 'badge-info'; break;
      case 'delhi_ncr': className = 'badge-error'; break;
    }
    return <span className={`badge ${className}`}>{city.replace('_', ' ')}</span>;
  };

  const columns: Column<HubResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'city', header: 'City', render: (value) => getCityBadge(value as string) },
    { key: 'daily_capacity', header: 'Capacity' },
    { key: 'orders_today', header: 'Orders Today' },
    { 
      key: 'utilization_percent', 
      header: 'Utilization', 
      render: (value) => <UtilizationBar percent={value as number} />
    },
    { key: 'status', header: 'Status', render: (value, row) => <StatusPill status={value as HubStatus} id={row.id} /> },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/hubs/${row.id}`)}>
            Details
          </button>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Hubs</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <p className="page-subtitle">Manage delivery hub network</p>
          <button className="btn-icon" onClick={() => loadHubs(filters)} title="Refresh">
            ↻
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Hub
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">City</label>
          <select
            className="select"
            value={filters.city || ''}
            onChange={(e) => setFilters({ ...filters, city: e.target.value as HubCity || undefined })}
          >
            <option value="">All Cities</option>
            {HUB_CITY_OPTIONS.map(option => (
              <option key={option} value={option}>{option.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as HubStatus || undefined })}
          >
            <option value="">All Status</option>
            {HUB_STATUS_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <div style={{ color: 'var(--color-error)', textAlign: 'center' }}>{error}</div>
          </div>
        </div>
      )}

      <DataTable
        data={hubs}
        columns={columns}
        loading={loading}
        emptyMessage="No hubs found"
      />

      {(showCreateModal || editingHub) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingHub ? 'Edit Hub' : 'Create Hub'}
              </h3>
              <button
                className="btn-icon"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingHub(null);
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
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
                <label className="form-label">City *</label>
                <select
                  className="form-select"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value as HubCity })}
                  required
                >
                  {HUB_CITY_OPTIONS.map(option => (
                    <option key={option} value={option}>{option.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Address *</label>
                <textarea
                  className="form-textarea"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Daily Capacity *</label>
                <input
                  type="number"
                  className="form-input"
                  min="100"
                  max="1000"
                  value={form.daily_capacity}
                  onChange={(e) => setForm({ ...form, daily_capacity: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Area (sq ft)</label>
                <input
                  type="number"
                  className="form-input"
                  min="1000"
                  value={form.area_sqft}
                  onChange={(e) => setForm({ ...form, area_sqft: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as HubStatus })}
                >
                  {HUB_STATUS_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingHub(null);
                }}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={editingHub ? handleEdit : handleCreate}
              >
                {editingHub ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <div>{toast}</div>
          <button className="btn-icon" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}