import { useState, useEffect } from 'react';
import { list_menu_items, list_restaurants, create_menu_item, update_menu_item, delete_menu_item } from '../api-client';
import type { MenuItemResponse, MenuItemCreate, MenuItemUpdate, MenuItemListParams, RestaurantResponse, MenuCategory } from '../types';
import { MENU_CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function MenuItemsPage() {
  const [menuItems, setMenuItems] = useState<MenuItemResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<MenuItemListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<MenuItemResponse | null>(null);
  const [formData, setFormData] = useState<MenuItemCreate>({
    restaurant_id: '',
    name: '',
    price: 0,
    category: 'main',
    is_available: true,
  });
  const [saving, setSaving] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: MenuItemListParams) => {
    setLoading(true);
    try {
      const [itemsData, restaurantsData] = await Promise.all([
        list_menu_items(params),
        list_restaurants({ page_size: 100 }),
      ]);
      setMenuItems(itemsData.items);
      setTotal(itemsData.total);
      setPage(itemsData.page);
      setTotalPages(itemsData.total_pages);
      setRestaurants(restaurantsData.items);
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

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_menu_item(formData);
      setToast({ message: 'Menu item created successfully', type: 'success' });
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      const updateData: MenuItemUpdate = {
        name: formData.name,
        price: formData.price,
        category: formData.category,
        description: formData.description,
        prep_time_minutes: formData.prep_time_minutes,
        is_available: formData.is_available,
      };
      await update_menu_item(editItem.id, updateData);
      setToast({ message: 'Menu item updated successfully', type: 'success' });
      setEditItem(null);
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this menu item?')) return;
    try {
      await delete_menu_item(id);
      setToast({ message: 'Menu item deleted successfully', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleToggleAvailability = async (item: MenuItemResponse) => {
    try {
      await update_menu_item(item.id, { is_available: !item.is_available });
      setToast({ message: `Item ${item.is_available ? 'unavailable' : 'available'}`, type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const resetForm = () => {
    setFormData({
      restaurant_id: '',
      name: '',
      price: 0,
      category: 'main',
      is_available: true,
    });
  };

  const openEditModal = (item: MenuItemResponse) => {
    setEditItem(item);
    setFormData({
      restaurant_id: item.restaurant_id,
      name: item.name,
      price: item.price,
      category: item.category,
      description: item.description || undefined,
      prep_time_minutes: item.prep_time_minutes,
      is_available: item.is_available,
    });
    setShowModal(true);
  };

  const formatCurrency = (value: number) => `$${value.toFixed(2)}`;

  const columns: Column<MenuItemResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'category',
      header: 'Category',
      render: (value) => <span className="pill pill-blue">{String(value)}</span>,
    },
    {
      key: 'price',
      header: 'Price',
      render: (value) => formatCurrency(Number(value)),
    },
    {
      key: 'is_available',
      header: 'Available',
      render: (value, row) => (
        <div
          className={`toggle ${value ? 'active' : ''}`}
          onClick={(e) => { e.stopPropagation(); handleToggleAvailability(row); }}
        />
      ),
    },
    {
      key: 'prep_time_minutes',
      header: 'Prep Time',
      render: (value) => `${value} min`,
    },
    { key: 'restaurant_name', header: 'Restaurant' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Menu Items</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Menu Item</button>
      </div>

      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.restaurant_id || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, restaurant_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Restaurants</option>
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.category || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, category: (e.target.value || undefined) as MenuCategory | undefined, page: 1 }))}
        >
          <option value="">All Categories</option>
          {MENU_CATEGORY_OPTIONS.map((c) => (
            <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.is_available === undefined ? '' : String(filters.is_available)}
          onChange={(e) => setFilters((prev) => ({ ...prev, is_available: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}
        >
          <option value="">All</option>
          <option value="true">Available</option>
          <option value="false">Unavailable</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading menu items...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : menuItems.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🍔</div>
            <p>No menu items found</p>
          </div>
        ) : (
          <>
            <DataTable data={menuItems} columns={columns} keyField="id" />
            <div className="pagination">
              <div className="pagination-info">Showing {menuItems.length} of {total} items</div>
              <div className="pagination-buttons">
                <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters((prev) => ({ ...prev, page: page - 1 }))}>Previous</button>
                <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((prev) => ({ ...prev, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); resetForm(); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Menu Item' : 'Add Menu Item'}</h3>
              <button className="icon-btn" onClick={() => { setShowModal(false); setEditItem(null); resetForm(); }}>✕</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Restaurant</label>
                  <select
                    className="form-select"
                    value={formData.restaurant_id}
                    onChange={(e) => setFormData({ ...formData, restaurant_id: e.target.value })}
                  >
                    <option value="">Select restaurant</option>
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
              )}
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
                <label className="form-label required">Price</label>
                <input
                  type="number"
                  className="form-input"
                  min="0.01"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select
                  className="form-select"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as MenuCategory })}
                >
                  {MENU_CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                  ))}
                </select>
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
                <label className="form-label">Prep Time (minutes)</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  max="120"
                  value={formData.prep_time_minutes || ''}
                  onChange={(e) => setFormData({ ...formData, prep_time_minutes: e.target.value ? Number(e.target.value) : undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={formData.is_available ?? true}
                    onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                  />
                  Available
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); resetForm(); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={saving}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}