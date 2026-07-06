import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  ItemResponse, 
  ItemRequest, 
  ItemListParams,
  Category,
  Rarity,
  CATEGORY_OPTIONS,
  RARITY_OPTIONS
} from '../types';
import { 
  get_items, 
  create_item, 
  update_item, 
  delete_item 
} from '../api-client';

function ItemsPage() {
  const [items, setItems] = useState<ItemResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<ItemListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ItemResponse | null>(null);
  const [form, setForm] = useState<ItemRequest>({
    name: '',
    description: '',
    category: 'weapon',
    rarity: 'common',
    value: 0,
    stack_size: 1,
    is_tradeable: true
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadItems = async (params: ItemListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_items(params);
      setItems(response.data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof ItemListParams, value: string) => {
    if (debounce) clearTimeout(debounce);
    const newDebounce = setTimeout(() => {
      setFilters(prev => ({
        ...prev,
        [key]: value || undefined
      }));
    }, 300);
    setDebounce(newDebounce);
  };

  const handleCreate = async () => {
    try {
      const newItem = await create_item(form);
      setItems(prev => [...prev, newItem]);
      setShowModal(false);
      setForm({
        name: '',
        description: '',
        category: 'weapon',
        rarity: 'common',
        value: 0,
        stack_size: 1,
        is_tradeable: true
      });
      setToast('Item created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (item: ItemResponse) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description,
      category: item.category,
      rarity: item.rarity,
      value: item.value,
      stack_size: item.stack_size,
      is_tradeable: item.is_tradeable
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!editingItem) return;
    try {
      const updatedItem = await update_item(editingItem.id, form);
      setItems(prev => prev.map(i => i.id === editingItem.id ? updatedItem : i));
      setShowModal(false);
      setEditingItem(null);
      setToast('Item updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await delete_item(id);
      setItems(prev => prev.filter(i => i.id !== id));
      setToast('Item deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const getCategoryPillClass = (category: Category) => {
    switch (category) {
      case 'weapon': return 'pill pill-red';
      case 'armor': return 'pill pill-blue';
      case 'consumable': return 'pill pill-green';
      case 'material': return 'pill pill-brown';
      case 'key_item': return 'pill pill-gold';
      default: return 'pill pill-gray';
    }
  };

  const getRarityPillClass = (rarity: Rarity) => {
    switch (rarity) {
      case 'common': return 'pill pill-gray';
      case 'uncommon': return 'pill pill-green';
      case 'rare': return 'pill pill-blue';
      case 'epic': return 'pill pill-purple';
      case 'legendary': return 'pill pill-orange';
      default: return 'pill pill-gray';
    }
  };

  const columns: Column<ItemResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'category', 
      header: 'Category',
      render: (value) => <span className={getCategoryPillClass(value as Category)}>{String(value).replace('_', ' ')}</span>
    },
    { 
      key: 'rarity', 
      header: 'Rarity',
      render: (value) => <span className={getRarityPillClass(value as Rarity)}>{value}</span>
    },
    { key: 'value', header: 'Value' },
    { key: 'stack_size', header: 'Stack Size' },
    { 
      key: 'is_tradeable', 
      header: 'Tradeable',
      render: (value) => value ? '✓' : '✗'
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary btn-icon"
            onClick={() => handleEdit(row)}
          >
            ✏️
          </button>
          <button 
            className="btn btn-danger btn-icon"
            onClick={() => handleDelete(row.id)}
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
        <h1 className="page-title">Inventory</h1>
        <p className="page-description">Manage your game items and equipment</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name..."
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="filter-select"
            onChange={(e) => handleFilterChange('category', e.target.value)}
          >
            <option value="">All</option>
            {CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>{category.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Rarity</label>
          <select
            className="filter-select"
            onChange={(e) => handleFilterChange('rarity', e.target.value)}
          >
            <option value="">All</option>
            {RARITY_OPTIONS.map(rarity => (
              <option key={rarity} value={rarity}>{rarity}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <button 
            className="btn btn-secondary"
            onClick={() => loadItems(filters)}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      <div className="actions">
        <button 
          className="btn btn-primary"
          onClick={() => {
            setEditingItem(null);
            setForm({
              name: '',
              description: '',
              category: 'weapon',
              rarity: 'common',
              value: 0,
              stack_size: 1,
              is_tradeable: true
            });
            setShowModal(true);
          }}
        >
          + Add Item
        </button>
      </div>

      <DataTable data={items} columns={columns} loading={loading} />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingItem ? 'Edit Item' : 'Create Item'}
              </h2>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  value={form.category}
                  onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value as Category }))}
                  required
                >
                  {CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Rarity *</label>
                <select
                  className="form-select"
                  value={form.rarity}
                  onChange={(e) => setForm(prev => ({ ...prev, rarity: e.target.value as Rarity }))}
                  required
                >
                  {RARITY_OPTIONS.map(rarity => (
                    <option key={rarity} value={rarity}>{rarity}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Value</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  value={form.value}
                  onChange={(e) => setForm(prev => ({ ...prev, value: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Stack Size</label>
                <input
                  type="number"
                  min="1"
                  className="form-input"
                  value={form.stack_size}
                  onChange={(e) => setForm(prev => ({ ...prev, stack_size: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    checked={form.is_tradeable}
                    onChange={(e) => setForm(prev => ({ ...prev, is_tradeable: e.target.checked }))}
                  />
                  Is Tradeable
                </label>
              </div>
            </div>
            <div className="modal-actions">
              <button 
                className="btn btn-secondary"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={editingItem ? handleUpdate : handleCreate}
                disabled={!form.name || !form.category || !form.rarity}
              >
                {editingItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default ItemsPage;