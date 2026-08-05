import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_inventory_items, create_inventory_item, update_inventory_item, delete_inventory_item } from '../api-client';
import type { InventoryItemResponse, InventoryListParams, CreateInventoryItemInput } from '../types';
import { CLASSIFICATION_OPTIONS, STATUS_OPTIONS } from '../types';

function InventoryItemsPage() {
  const [items, setItems] = useState<InventoryItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<InventoryListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItemResponse | null>(null);
  const [form, setForm] = useState<CreateInventoryItemInput>({
    sku_code: '',
    description: '',
    classification: 'A',
    on_hand_qty: 0,
    min_stock_level: 0,
    max_stock_level: 0,
    reorder_point: 0,
    cost_per_unit: 0,
    supplier_code: '',
    lead_time_days: 7
  });

  const loadData = async (params: InventoryListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_inventory_items(params);
      setItems(data.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof InventoryListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' || value === 'all' ? undefined : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingItem) {
        const updated = await update_inventory_item(editingItem.id, form);
        setItems(items.map(item => item.id === editingItem.id ? updated : item));
        setToast('Item updated successfully');
      } else {
        const created = await create_inventory_item(form);
        setItems([...items, created]);
        setToast('Item created successfully');
      }
      closeModal();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (item: InventoryItemResponse) => {
    setEditingItem(item);
    setForm({
      sku_code: item.sku_code,
      description: item.description,
      classification: item.classification,
      on_hand_qty: item.on_hand_qty,
      min_stock_level: item.min_stock_level,
      max_stock_level: item.max_stock_level,
      reorder_point: item.reorder_point,
      cost_per_unit: item.cost_per_unit,
      supplier_code: item.supplier_code,
      lead_time_days: item.lead_time_days
    });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await delete_inventory_item(id);
      setItems(items.filter(item => item.id !== id));
      setToast('Item deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingItem(null);
    setForm({
      sku_code: '',
      description: '',
      classification: 'A',
      on_hand_qty: 0,
      min_stock_level: 0,
      max_stock_level: 0,
      reorder_point: 0,
      cost_per_unit: 0,
      supplier_code: '',
      lead_time_days: 7
    });
  };

  const getStatusPill = (status: string) => {
    const classes = {
      in_stock: 'pill pill-green',
      low_stock: 'pill pill-yellow',
      out_of_stock: 'pill pill-red',
      reorder_needed: 'pill pill-orange'
    };
    return <span className={classes[status as keyof typeof classes]}>{status.replace('_', ' ')}</span>;
  };

  const columns: Column<InventoryItemResponse>[] = [
    { key: 'sku_code', header: 'SKU Code' },
    { key: 'description', header: 'Description' },
    { key: 'classification', header: 'Class', render: (value) => <span className="pill pill-gray">{value}</span> },
    { key: 'on_hand_qty', header: 'On Hand' },
    { key: 'reorder_point', header: 'Reorder Point' },
    { key: 'status', header: 'Status', render: (value) => getStatusPill(String(value)) },
    { key: 'supplier_code', header: 'Supplier' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => handleEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Inventory Items</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Item
        </button>
      </div>

      <div className="filters">
        <input
          className="filter-input"
          placeholder="Search SKU..."
          value={filters.sku_code || ''}
          onChange={(e) => handleFilterChange('sku_code', e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || 'all'}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="all">All Status</option>
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.classification || 'all'}
          onChange={(e) => handleFilterChange('classification', e.target.value)}
        >
          <option value="all">All Classifications</option>
          {CLASSIFICATION_OPTIONS.map(cls => (
            <option key={cls} value={cls}>{cls}</option>
          ))}
        </select>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>
          🔄
        </button>
      </div>

      {error && (
        <div className="toast toast-error">
          {error}
        </div>
      )}

      <DataTable 
        data={items}
        columns={columns}
        loading={loading}
        emptyMessage="No inventory items found."
      />

      {(showCreateModal || editingItem) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingItem ? 'Edit Item' : 'Create Item'}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">SKU Code *</label>
                  <input
                    className="form-input"
                    required
                    value={form.sku_code}
                    onChange={(e) => setForm({...form, sku_code: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <input
                    className="form-input"
                    required
                    value={form.description}
                    onChange={(e) => setForm({...form, description: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Classification *</label>
                  <select
                    className="form-select"
                    required
                    value={form.classification}
                    onChange={(e) => setForm({...form, classification: e.target.value as 'A' | 'B' | 'C'})}
                  >
                    {CLASSIFICATION_OPTIONS.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">On Hand Qty</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    value={form.on_hand_qty}
                    onChange={(e) => setForm({...form, on_hand_qty: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Min Stock Level *</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    required
                    value={form.min_stock_level}
                    onChange={(e) => setForm({...form, min_stock_level: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Stock Level *</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    required
                    value={form.max_stock_level}
                    onChange={(e) => setForm({...form, max_stock_level: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reorder Point *</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    required
                    value={form.reorder_point}
                    onChange={(e) => setForm({...form, reorder_point: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Cost Per Unit *</label>
                  <input
                    className="form-input"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.cost_per_unit}
                    onChange={(e) => setForm({...form, cost_per_unit: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Supplier Code *</label>
                  <input
                    className="form-input"
                    required
                    value={form.supplier_code}
                    onChange={(e) => setForm({...form, supplier_code: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Lead Time Days</label>
                  <input
                    className="form-input"
                    type="number"
                    min="1"
                    value={form.lead_time_days}
                    onChange={(e) => setForm({...form, lead_time_days: Number(e.target.value)})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default InventoryItemsPage;