import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_delivery_partners, create_delivery_partner, update_delivery_partner } from '../api-client';
import { DeliveryPartnerResponse, DeliveryPartnersListParams, DeliveryPartnerRequest, VEHICLE_TYPE_OPTIONS, DELIVERY_PARTNER_STATUS_OPTIONS } from '../types';

function DeliveryPartnersPage() {
  const [partners, setPartners] = useState<DeliveryPartnerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DeliveryPartnersListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState<DeliveryPartnerResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toggleStates, setToggleStates] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [createForm, setCreateForm] = useState<DeliveryPartnerRequest>({
    name: '',
    phone: '',
    vehicle_type: 'bike',
    vehicle_number: '',
    city: '',
    current_latitude: undefined,
    current_longitude: undefined
  });

  const [editForm, setEditForm] = useState<DeliveryPartnerRequest | null>(null);

  useEffect(() => {
    const statusFromUrl = searchParams.get('status');
    if (statusFromUrl) {
      setFilters(prev => ({ ...prev, status: statusFromUrl as any }));
    }
  }, [searchParams]);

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
      const response = await get_delivery_partners(filters);
      setPartners(response.items);
      const states: Record<string, boolean> = {};
      response.items.forEach(item => {
        states[item.id] = item.is_active;
      });
      setToggleStates(states);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newPartner = await create_delivery_partner(createForm);
      setPartners(prev => [...prev, newPartner]);
      setToggleStates(prev => ({ ...prev, [newPartner.id]: newPartner.is_active }));
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        phone: '',
        vehicle_type: 'bike',
        vehicle_number: '',
        city: '',
        current_latitude: undefined,
        current_longitude: undefined
      });
      setToast('Delivery partner created successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPartner || !editForm) return;
    try {
      setSubmitting(true);
      const updated = await update_delivery_partner(editingPartner.id, editForm);
      setPartners(prev => prev.map(p => p.id === updated.id ? updated : p));
      setToggleStates(prev => ({ ...prev, [updated.id]: updated.is_active }));
      setShowEditModal(false);
      setEditingPartner(null);
      setEditForm(null);
      setToast('Delivery partner updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (partner: DeliveryPartnerResponse) => {
    try {
      const newActiveState = !toggleStates[partner.id];
      const updateData: DeliveryPartnerRequest = {
        name: partner.name,
        phone: partner.phone,
        vehicle_type: partner.vehicle_type,
        vehicle_number: partner.vehicle_number || '',
        city: partner.city,
        current_latitude: partner.current_latitude,
        current_longitude: partner.current_longitude
      };
      const updated = await update_delivery_partner(partner.id, updateData);
      setPartners(prev => prev.map(p => p.id === updated.id ? updated : p));
      setToggleStates(prev => ({ ...prev, [partner.id]: newActiveState }));
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (partner: DeliveryPartnerResponse) => {
    setEditingPartner(partner);
    setEditForm({
      name: partner.name,
      phone: partner.phone,
      vehicle_type: partner.vehicle_type,
      vehicle_number: partner.vehicle_number || '',
      city: partner.city,
      current_latitude: partner.current_latitude,
      current_longitude: partner.current_longitude
    });
    setShowEditModal(true);
  };

  const getStatusClass = (status: string) => {
    const statusMap: Record<string, string> = {
      available: 'status-available',
      busy: 'status-busy',
      offline: 'status-offline'
    };
    return statusMap[status] || '';
  };

  const columns: Column<DeliveryPartnerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'city', header: 'City' },
    {
      key: 'vehicle_type',
      header: 'Vehicle',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (value) => value ? `${Number(value).toFixed(1)} ⭐` : 'N/A'
    },
    { key: 'total_deliveries', header: 'Deliveries' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'is_active',
      header: 'Active',
      render: (_, row) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={toggleStates[row.id] || false}
            onChange={() => handleToggle(row)}
          />
          <span className="toggle-slider"></span>
        </label>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            ✏️
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/delivery-partners/${row.id}`)}>
            Details
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Delivery Partners</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => loadData()}>
            🔄 Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Partner
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
            >
              <option value="">All statuses</option>
              {DELIVERY_PARTNER_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">City</label>
            <input
              type="text"
              className="form-input"
              value={filters.city || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, city: e.target.value }))}
              placeholder="Filter by city"
            />
          </div>
        </div>
      </div>

      <DataTable data={partners} columns={columns} loading={loading} emptyMessage="No delivery partners found" />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <form onSubmit={handleCreate}>
              <div className="modal-header">
                <h3 className="modal-title">Add New Delivery Partner</h3>
                <button type="button" className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={createForm.phone}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vehicle Type *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.vehicle_type}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, vehicle_type: e.target.value as any }))}
                    >
                      {VEHICLE_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vehicle Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.vehicle_number}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, vehicle_number: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.city}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, city: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Current Latitude</label>
                    <input
                      type="number"
                      className="form-input"
                      step="any"
                      value={createForm.current_latitude || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, current_latitude: Number(e.target.value) || undefined }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Current Longitude</label>
                    <input
                      type="number"
                      className="form-input"
                      step="any"
                      value={createForm.current_longitude || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, current_longitude: Number(e.target.value) || undefined }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="loading-spinner"></span> : 'Create Partner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <form onSubmit={handleEdit}>
              <div className="modal-header">
                <h3 className="modal-title">Edit Delivery Partner</h3>
                <button type="button" className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={editForm.phone}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, phone: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vehicle Type *</label>
                    <select
                      className="form-select"
                      required
                      value={editForm.vehicle_type}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, vehicle_type: e.target.value as any } : null)}
                    >
                      {VEHICLE_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vehicle Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.vehicle_number}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, vehicle_number: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.city}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, city: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Current Latitude</label>
                    <input
                      type="number"
                      className="form-input"
                      step="any"
                      value={editForm.current_latitude || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, current_latitude: Number(e.target.value) || undefined } : null)}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Current Longitude</label>
                    <input
                      type="number"
                      className="form-input"
                      step="any"
                      value={editForm.current_longitude || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, current_longitude: Number(e.target.value) || undefined } : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="loading-spinner"></span> : 'Update Partner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default DeliveryPartnersPage;