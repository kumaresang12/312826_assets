import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  StoreResponse, 
  StoreRequest, 
  StoreListParams, 
  StoreStatus,
  STORE_STATUS_OPTIONS
} from '../types';
import { 
  get_stores, 
  create_store, 
  update_store 
} from '../api-client';

export default function StoresPage() {
  const [stores, setStores] = useState<StoreResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingStore, setEditingStore] = useState<StoreResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<StoreListParams>({});
  const [form, setForm] = useState<StoreRequest>({
    name: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    phone: '',
    manager_email: '',
    bopis_enabled: true,
    ship_from_store_enabled: true,
    status: 'active'
  });
  const [statusDropdowns, setStatusDropdowns] = useState<Record<string, boolean>>({});

  const loadStores = async (params: StoreListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_stores(params);
      setStores(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStores(filters);
  }, [filters]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingStore) {
        const updated = await update_store(editingStore.id, form);
        setStores(stores.map(s => s.id === updated.id ? updated : s));
        setToast('Store updated successfully');
      } else {
        const created = await create_store(form);
        setStores([...stores, created]);
        setToast('Store created successfully');
      }
      setShowModal(false);
      setEditingStore(null);
      setForm({
        name: '',
        address: '',
        city: '',
        state: '',
        zip_code: '',
        phone: '',
        manager_email: '',
        bopis_enabled: true,
        ship_from_store_enabled: true,
        status: 'active'
      });
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (store: StoreResponse) => {
    setEditingStore(store);
    setForm({
      name: store.name,
      address: store.address,
      city: store.city || '',
      state: store.state || '',
      zip_code: store.zip_code || '',
      phone: store.phone || '',
      manager_email: store.manager_email,
      bopis_enabled: store.bopis_enabled,
      ship_from_store_enabled: store.ship_from_store_enabled,
      status: store.status
    });
    setShowModal(true);
  };

  const handleStatusChange = async (store: StoreResponse, newStatus: StoreStatus) => {
    try {
      const updated = await update_store(store.id, { ...store, status: newStatus });
      setStores(stores.map(s => s.id === updated.id ? updated : s));
      setStatusDropdowns({});
      setToast('Status updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleBopisToggle = async (store: StoreResponse) => {
    try {
      const updated = await update_store(store.id, { 
        ...store, 
        bopis_enabled: !store.bopis_enabled 
      });
      setStores(stores.map(s => s.id === updated.id ? updated : s));
      setToast('BOPIS setting updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<StoreResponse>[] = [
    { key: 'store_code', header: 'Store Code' },
    { key: 'name', header: 'Name' },
    { key: 'city', header: 'City' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div className="dropdown">
          <button
            className={`status-pill status-${value}`}
            onClick={() => setStatusDropdowns({ 
              ...statusDropdowns, 
              [row.id]: !statusDropdowns[row.id] 
            })}
          >
            {String(value)}
          </button>
          {statusDropdowns[row.id] && (
            <div className="dropdown-menu">
              {STORE_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleStatusChange(row, status)}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'bopis_enabled',
      header: 'BOPIS',
      render: (value, row) => (
        <button
          className={`toggle ${value ? 'toggle-true' : 'toggle-false'}`}
          onClick={() => handleBopisToggle(row)}
        >
          {value ? '✓' : '✗'}
        </button>
      )
    },
    {
      key: 'ship_from_store_enabled',
      header: 'Ship from Store',
      render: (value) => (
        <span className={`toggle ${value ? 'toggle-true' : 'toggle-false'}`}>
          {value ? '✓' : '✗'}
        </span>
      )
    },
    { key: 'manager_email', header: 'Manager Email' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Stores</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add Store
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search stores..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as StoreStatus || undefined })}
          >
            <option value="">All Statuses</option>
            {STORE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">BOPIS Enabled</label>
          <div className="checkbox-wrapper">
            <input
              type="checkbox"
              className="form-checkbox"
              checked={filters.bopis_enabled || false}
              onChange={(e) => setFilters({ ...filters, bopis_enabled: e.target.checked || undefined })}
            />
          </div>
        </div>
      </div>

      <DataTable 
        data={stores} 
        columns={columns} 
        loading={loading}
        emptyMessage="No stores found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStore ? 'Edit Store' : 'Create Store'}
              </h3>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowModal(false);
                  setEditingStore(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Manager Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={form.manager_email}
                      onChange={(e) => setForm({ ...form, manager_email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">ZIP Code</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.zip_code}
                      onChange={(e) => setForm({ ...form, zip_code: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as StoreStatus })}
                    >
                      {STORE_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
                <div className="form-grid">
                  <div className="checkbox-wrapper">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={form.bopis_enabled}
                      onChange={(e) => setForm({ ...form, bopis_enabled: e.target.checked })}
                    />
                    <label className="form-label">BOPIS Enabled</label>
                  </div>
                  <div className="checkbox-wrapper">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={form.ship_from_store_enabled}
                      onChange={(e) => setForm({ ...form, ship_from_store_enabled: e.target.checked })}
                    />
                    <label className="form-label">Ship from Store Enabled</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingStore(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingStore ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}