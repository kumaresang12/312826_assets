import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_menu_items, list_categories, create_menu_item, update_menu_item, delete_menu_item, toggle_menu_item_availability, create_category, update_category, delete_category } from '../api-client';
import type { MenuItemResponse, MenuItemListParams, MenuItemCreateRequest, MenuItemUpdateRequest, CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MenuPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<MenuItemResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MenuItemListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [itemModal, setItemModal] = useState<'create' | 'edit' | null>(null);
  const [editingItem, setEditingItem] = useState<MenuItemResponse | null>(null);
  const [itemForm, setItemForm] = useState<MenuItemCreateRequest>({ name: '', price: 0, category_id: '', prep_time_minutes: 15 });
  const [catModal, setCatModal] = useState<'create' | 'edit' | null>(null);
  const [editingCat, setEditingCat] = useState<CategoryResponse | null>(null);
  const [catForm, setCatForm] = useState<CategoryCreateRequest>({ name: '', display_order: 0 });
  const [saving, setSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadItems = async (params: MenuItemListParams) => {
    setLoading(true);
    try {
      const data = await list_menu_items({ ...params, page, page_size: 20 });
      setItems(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadCategories = async () => {
    try {
      const data = await list_categories();
      setCategories(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadItems(filters);
    loadCategories();
  }, [filters, page]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCategoryFilter = (catId: string) => {
    setFilters(f => ({ ...f, category: catId === 'all' ? undefined : catId }));
    setPage(1);
  };
  const handleAvailabilityFilter = (value: string) => {
    setFilters(f => ({ ...f, is_available: value === 'all' ? undefined : value === 'true' }));
    setPage(1);
  };
  const handleToggleAvailability = async (item: MenuItemResponse) => {
    try {
      const updated = await toggle_menu_item_availability(item.id, { is_available: !item.is_available });
      setItems(prev => prev.map(i => i.id === item.id ? updated : i));
      setToast(`${item.name} is now ${updated.is_available ? 'available' : 'unavailable'}`);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openCreateItem = () => {
    setItemForm({ name: '', price: 0, category_id: categories[0]?.id || '', prep_time_minutes: 15, is_available: true, is_vegetarian: false, is_bestseller: false });
    setEditingItem(null);
    setItemModal('create');
  };
  const openEditItem = (item: MenuItemResponse) => {
    setItemForm({ name: item.name, description: item.description, price: item.price, category_id: item.category_id, prep_time_minutes: item.prep_time_minutes, is_available: item.is_available, is_vegetarian: item.is_vegetarian, is_bestseller: item.is_bestseller, image_url: item.image_url });
    setEditingItem(item);
    setItemModal('edit');
  };
  const handleSaveItem = async () => {
    setSaving(true);
    try {
      if (itemModal === 'create') {
        const created = await create_menu_item(itemForm);
        setItems(prev => [created, ...prev]);
        setToast('Menu item created');
      } else if (editingItem) {
        const updateData: MenuItemUpdateRequest = { ...itemForm };
        const updated = await update_menu_item(editingItem.id, updateData);
        setItems(prev => prev.map(i => i.id === editingItem.id ? updated : i));
        setToast('Menu item updated');
      }
      setItemModal(null);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteItem = async (item: MenuItemResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_menu_item(item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setToast('Menu item deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openCreateCat = () => {
    setCatForm({ name: '', display_order: 0 });
    setEditingCat(null);
    setCatModal('create');
  };
  const openEditCat = (cat: CategoryResponse) => {
    setCatForm({ name: cat.name, display_order: cat.display_order });
    setEditingCat(cat);
    setCatModal('edit');
  };
  const handleSaveCat = async () => {
    setSaving(true);
    try {
      if (catModal === 'create') {
        const created = await create_category(catForm);
        setCategories(prev => [...prev, created]);
        setToast('Category created');
      } else if (editingCat) {
        const updateData: CategoryUpdateRequest = { ...catForm };
        const updated = await update_category(editingCat.id, updateData);
        setCategories(prev => prev.map(c => c.id === editingCat.id ? updated : c));
        setToast('Category updated');
      }
      setCatModal(null);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteCat = async (cat: CategoryResponse) => {
    if (!window.confirm(`Delete category "${cat.name}"? This may fail if items exist.`)) return;
    try {
      await delete_category(cat.id);
      setCategories(prev => prev.filter(c => c.id !== cat.id));
      setToast('Category deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<MenuItemResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {row.name}
        {row.is_vegetarian && <span className="badge-veg" title="Vegetarian">🌱</span>}
        {row.is_bestseller && <span className="badge-bestseller" title="Bestseller">⭐</span>}
      </div>
    )},
    { key: 'category_name', header: 'Category' },
    { key: 'price', header: 'Price', render: v => `CHF ${Number(v).toFixed(2)}` },
    { key: 'prep_time_minutes', header: 'Prep Time', render: v => `${v} min` },
    { key: 'is_available', header: 'Available', render: (_, row) => (
      <div className={`toggle ${row.is_available ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); handleToggleAvailability(row); }} />
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEditItem(row)} title="Edit">✏️</button>
        <button className="icon-btn delete" onClick={() => handleDeleteItem(row)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Menu</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={openCreateCat}>+ Add Category</button>
          <button className="btn btn-primary" onClick={openCreateItem}>+ Add Menu Item</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Categories</h3>
        {categories.length === 0 ? <div className="empty-state">No categories yet</div> : (
          <div className="category-list">
            {categories.map(cat => (
              <div key={cat.id} className="category-item">
                <span>{cat.name} ({cat.item_count} items)</span>
                <div className="actions-cell">
                  <button className="icon-btn" onClick={() => openEditCat(cat)} title="Edit">✏️</button>
                  <button className="icon-btn delete" onClick={() => handleDeleteCat(cat)} title="Delete">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.category || 'all'} onChange={e => handleCategoryFilter(e.target.value)}>
            <option value="all">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="filter-select" value={filters.is_available === undefined ? 'all' : String(filters.is_available)} onChange={e => handleAvailabilityFilter(e.target.value)}>
            <option value="all">All Items</option>
            <option value="true">Available</option>
            <option value="false">Unavailable</option>
          </select>
          <input type="text" className="filter-input" placeholder="Search menu..." onChange={e => handleSearch(e.target.value)} />
        </div>
        {loading ? <div className="loading"><div className="spinner" /></div> : (
          <>
            <DataTable data={items} columns={columns} keyExtractor={i => i.id} onRowClick={i => navigate(`/menu/${i.id}`)} />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span>Page {page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {itemModal && (
        <div className="modal-overlay" onClick={() => setItemModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{itemModal === 'create' ? 'Add Menu Item' : 'Edit Menu Item'}</h2>
              <button className="modal-close" onClick={() => setItemModal(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={itemForm.name} onChange={e => setItemForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" rows={2} value={itemForm.description || ''} onChange={e => setItemForm(f => ({ ...f, description: e.target.value || null }))} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Price (CHF) *</label>
                <input type="number" step="0.01" min="0.01" className="form-input" value={itemForm.price} onChange={e => setItemForm(f => ({ ...f, price: parseFloat(e.target.value) || 0 }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Prep Time (min) *</label>
                <input type="number" min="1" max="120" className="form-input" value={itemForm.prep_time_minutes} onChange={e => setItemForm(f => ({ ...f, prep_time_minutes: parseInt(e.target.value) || 15 }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-select" value={itemForm.category_id} onChange={e => setItemForm(f => ({ ...f, category_id: e.target.value }))}>
                <option value="">Select category...</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Image URL</label>
              <input className="form-input" value={itemForm.image_url || ''} onChange={e => setItemForm(f => ({ ...f, image_url: e.target.value || null }))} />
            </div>
            <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem' }}>
              <label className="form-checkbox">
                <input type="checkbox" checked={itemForm.is_available ?? true} onChange={e => setItemForm(f => ({ ...f, is_available: e.target.checked }))} />
                Available
              </label>
              <label className="form-checkbox">
                <input type="checkbox" checked={itemForm.is_vegetarian ?? false} onChange={e => setItemForm(f => ({ ...f, is_vegetarian: e.target.checked }))} />
                Vegetarian
              </label>
              <label className="form-checkbox">
                <input type="checkbox" checked={itemForm.is_bestseller ?? false} onChange={e => setItemForm(f => ({ ...f, is_bestseller: e.target.checked }))} />
                Bestseller
              </label>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setItemModal(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={!itemForm.name || !itemForm.category_id || saving} onClick={handleSaveItem}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {catModal && (
        <div className="modal-overlay" onClick={() => setCatModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{catModal === 'create' ? 'Add Category' : 'Edit Category'}</h2>
              <button className="modal-close" onClick={() => setCatModal(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={catForm.name} onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Display Order</label>
              <input type="number" min="0" className="form-input" value={catForm.display_order ?? 0} onChange={e => setCatForm(f => ({ ...f, display_order: parseInt(e.target.value) || 0 }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setCatModal(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={!catForm.name || saving} onClick={handleSaveCat}>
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