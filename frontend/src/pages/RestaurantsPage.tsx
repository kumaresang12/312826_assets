import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_restaurants, create_restaurant, update_restaurant, delete_restaurant } from '../api-client';
import type { RestaurantResponse, RestaurantCreate, RestaurantUpdate, RestaurantListParams, CuisineType, RestaurantStatus } from '../types';
import { CUISINE_TYPE_OPTIONS, RESTAURANT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function RestaurantsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<RestaurantListParams>({
    search: '',
    cuisine_type: undefined,
    status: (searchParams.get('status') as RestaurantStatus) || undefined,
    is_open: undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editRestaurant, setEditRestaurant] = useState<RestaurantResponse | null>(null);
  const [formData, setFormData] = useState<RestaurantCreate>({
    name: '',
    address: '',
    phone: '',
    cuisine_type: 'american',
    commission_rate: 0.15,
    is_open: true,
  });
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: RestaurantListParams) => {
    setLoading(true);
    try {
      const data = await list_restaurants(params);
      setRestaurants(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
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
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (key: keyof RestaurantListParams, value: string) => {
    if (key === 'is_open') {
      setFilters((prev) => ({
        ...prev,
        is_open: value === '' ? undefined : value === 'true',
        page: 1,
      }));
    } else {
      setFilters((prev) => ({
        ...prev,
        [key]: value === '' ? undefined : value,
        page: 1,
      }));
    }
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_restaurant(formData);
      setToast({ message: 'Restaurant created successfully', type: 'success' });
      setShowCreateModal(false);
      resetForm();
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editRestaurant) return;
    setSaving(true);
    try {
      const updateData: RestaurantUpdate = {
        name: formData.name,
        address: formData.address,
        phone: formData.phone,
        cuisine_type: formData.cuisine_type,
        commission_rate: formData.commission_rate,
        email: formData.email,
        description: formData.description,
        opening_hours: formData.opening_hours,
        is_open: formData.is_open,
      };
      await update_restaurant(editRestaurant.id, updateData);
      setToast({ message: 'Restaurant updated successfully', type: 'success' });
      setEditRestaurant(null);
      resetForm();
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this restaurant?')) return;
    try {
      await delete_restaurant(id);
      setToast({ message: 'Restaurant deleted successfully', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleStatusChange = async (id: string, newStatus: RestaurantStatus) => {
    try {
      await update_restaurant(id, { status: newStatus });
      setToast({ message: 'Status updated', type: 'success' });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleToggleOpen = async (restaurant: RestaurantResponse) => {
    try {
      await update_restaurant(restaurant.id, { is_open: !restaurant.is_open });
      setToast({ message: `Restaurant ${restaurant.is_open ? 'closed' : 'opened'}`, type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      address: '',
      phone: '',
      cuisine_type: 'american',
      commission_rate: 0.15,
      is_open: true,
    });
  };

  const openEditModal = (restaurant: RestaurantResponse) => {
    setEditRestaurant(restaurant);
    setFormData({
      name: restaurant.name,
      address: restaurant.address,
      phone: restaurant.phone,
      cuisine_type: restaurant.cuisine_type,
      commission_rate: restaurant.commission_rate,
      email: restaurant.email || undefined,
      description: restaurant.description || undefined,
      opening_hours: restaurant.opening_hours || undefined,
      is_open: restaurant.is_open,
    });
  };

  const getStatusPillClass = (status: string) => {
    const classes: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', pending: 'pill-yellow' };
    return classes[status] || 'pill-gray';
  };

  const getCuisineBadgeClass = (cuisine: string) => `cuisine-badge cuisine-${cuisine}`;

  const formatPercent = (value: number) => `${(value * 100).toFixed(1)}%`;

  const columns: Column<RestaurantResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'cuisine_type',
      header: 'Cuisine',
      render: (value) => <span className={getCuisineBadgeClass(String(value))}>{String(value)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div className="inline-dropdown">
          <span
            className={`pill ${getStatusPillClass(String(value))}`}
            style={{ cursor: 'pointer' }}
            onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
          >
            {String(value)} ▾
          </span>
          {statusDropdown === row.id && (
            <div className="inline-dropdown-menu">
              {RESTAURANT_STATUS_OPTIONS.map((s) => (
                <div key={s} className="inline-dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(row.id, s); }}>
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'is_open',
      header: 'Open',
      render: (value, row) => (
        <div
          className={`toggle ${value ? 'active' : ''}`}
          onClick={(e) => { e.stopPropagation(); handleToggleOpen(row); }}
        />
      ),
    },
    {
      key: 'commission_rate',
      header: 'Commission',
      render: (value) => formatPercent(Number(value)),
    },
    { key: 'total_orders', header: 'Orders' },
    {
      key: 'rating',
      header: 'Rating',
      render: (value) => value ? `${Number(value).toFixed(1)} ⭐` : '-',
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/restaurants/${row.id}`)}>View</button>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Restaurants</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Restaurant</button>
      </div>

      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name or cuisine..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.cuisine_type || ''}
          onChange={(e) => handleFilterChange('cuisine_type', e.target.value)}
        >
          <option value="">All Cuisines</option>
          {CUISINE_TYPE_OPTIONS.map((c) => (
            <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {RESTAURANT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.is_open === undefined ? '' : String(filters.is_open)}
          onChange={(e) => handleFilterChange('is_open', e.target.value)}
        >
          <option value="">All</option>
          <option value="true">Open</option>
          <option value="false">Closed</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading restaurants...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : restaurants.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🍽️</div>
            <p>No restaurants found</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreateModal(true)}>
              Add Your First Restaurant
            </button>
          </div>
        ) : (
          <>
            <DataTable data={restaurants} columns={columns} keyField="id" />
            <div className="pagination">
              <div className="pagination-info">
                Showing {restaurants.length} of {total} restaurants
              </div>
              <div className="pagination-buttons">
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={page <= 1}
                  onClick={() => setFilters((prev) => ({ ...prev, page: page - 1 }))}
                >
                  Previous
                </button>
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={page >= totalPages}
                  onClick={() => setFilters((prev) => ({ ...prev, page: page + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {(showCreateModal || editRestaurant) && (
        <div className="modal-overlay" onClick={() => { setShowCreateModal(false); setEditRestaurant(null); resetForm(); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editRestaurant ? 'Edit Restaurant' : 'Add Restaurant'}</h3>
              <button className="icon-btn" onClick={() => { setShowCreateModal(false); setEditRestaurant(null); resetForm(); }}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Cuisine Type</label>
                <select
                  className="form-select"
                  value={formData.cuisine_type}
                  onChange={(e) => setFormData({ ...formData, cuisine_type: e.target.value as CuisineType })}
                >
                  {CUISINE_TYPE_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Commission Rate (15-18%)</label>
                <input
                  type="number"
                  className="form-input"
                  min="0.15"
                  max="0.18"
                  step="0.01"
                  value={formData.commission_rate}
                  onChange={(e) => setFormData({ ...formData, commission_rate: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Opening Hours</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., Mon-Fri 9am-9pm"
                  value={formData.opening_hours || ''}
                  onChange={(e) => setFormData({ ...formData, opening_hours: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={formData.is_open}
                    onChange={(e) => setFormData({ ...formData, is_open: e.target.checked })}
                  />
                  Currently Open
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowCreateModal(false); setEditRestaurant(null); resetForm(); }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={editRestaurant ? handleUpdate : handleCreate} disabled={saving}>
                {saving ? 'Saving...' : editRestaurant ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}