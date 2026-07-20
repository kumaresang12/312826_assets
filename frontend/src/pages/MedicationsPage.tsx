import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { Medication, CreateMedicationRequest, UpdateMedicationRequest, MedicationListParams, MEDICATION_CATEGORY_OPTIONS } from '../types'
import { get_medications, create_medication, update_medication, delete_medication } from '../api-client'

export default function MedicationsPage() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingMedication, setEditingMedication] = useState<Medication | null>(null);
  const [filters, setFilters] = useState<MedicationListParams>({});
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [formData, setFormData] = useState<CreateMedicationRequest>({
    name: '',
    description: '',
    category: 'other',
    unit_price: 0,
    stock_quantity: 0,
    min_stock_level: 0,
    expiry_date: '',
    manufacturer: '',
  });

  useEffect(() => {
    const newFilters = { ...filters };
    if (selectedCategories.length > 0) {
      newFilters.category = selectedCategories;
    } else {
      delete newFilters.category;
    }
    setFilters(newFilters);
  }, [selectedCategories]);

  useEffect(() => {
    loadMedications();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadMedications = async () => {
    setLoading(true);
    try {
      const response = await get_medications(filters);
      setMedications(response.data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMedication) {
        const updated = await update_medication(editingMedication.id, formData as UpdateMedicationRequest);
        setMedications(prev => prev.map(m => m.id === updated.id ? updated : m));
        setToast('Medication updated successfully');
      } else {
        const created = await create_medication(formData);
        setMedications(prev => [...prev, created]);
        setToast('Medication created successfully');
      }
      setShowModal(false);
      setEditingMedication(null);
      resetForm();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (medication: Medication) => {
    setEditingMedication(medication);
    setFormData({
      name: medication.name,
      description: medication.description || '',
      category: medication.category,
      unit_price: medication.unit_price,
      stock_quantity: medication.stock_quantity,
      min_stock_level: medication.min_stock_level,
      expiry_date: medication.expiry_date,
      manufacturer: medication.manufacturer || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this medication?')) return;
    try {
      await delete_medication(id);
      setMedications(prev => prev.filter(m => m.id !== id));
      setToast('Medication deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStockUpdate = async (medication: Medication, newQuantity: number) => {
    try {
      const updated = await update_medication(medication.id, { stock_quantity: newQuantity });
      setMedications(prev => prev.map(m => m.id === updated.id ? updated : m));
      setToast('Stock updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleCategoryFilterChange = (category: string, checked: boolean) => {
    setSelectedCategories(prev =>
      checked ? [...prev, category] : prev.filter(c => c !== category)
    );
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: 'other',
      unit_price: 0,
      stock_quantity: 0,
      min_stock_level: 0,
      expiry_date: '',
      manufacturer: '',
    });
  };

  const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;

  const columns: Column<Medication>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'category',
      header: 'Category',
      render: (value) => String(value).replace('_', ' '),
    },
    {
      key: 'stock_quantity',
      header: 'Stock',
      render: (value, row) => (
        <input
          type="number"
          value={Number(value)}
          onChange={(e) => handleStockUpdate(row, Number(e.target.value))}
          className="form-input"
          style={{ width: '80px' }}
          min="0"
        />
      ),
    },
    { key: 'min_stock_level', header: 'Min Level' },
    {
      key: 'unit_price',
      header: 'Price',
      render: (value) => formatCurrency(Number(value)),
    },
    {
      key: 'expiry_date',
      header: 'Expiry',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'is_low_stock',
      header: 'Status',
      render: (value) => value ? <span className="badge badge-low-stock">LOW STOCK</span> : null,
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm" onClick={() => handleEdit(row)}>Edit</button>
          <button className="action-btn action-btn-danger" onClick={() => handleDelete(row.id)}>×</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pharmacy</h1>
        <button className="btn" onClick={() => setShowModal(true)}>+ Add Medication</button>
      </div>

      <div className="card">
        <div className="filters">
          <div className="form-group">
            <input
              type="text"
              placeholder="Search by name or description"
              className="form-input"
              value={filters.search || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Categories</label>
            <div className="checkbox-group">
              {MEDICATION_CATEGORY_OPTIONS.map(category => (
                <div key={category} className="checkbox-item">
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={selectedCategories.includes(category)}
                    onChange={(e) => handleCategoryFilterChange(category, e.target.checked)}
                  />
                  <label>{category}</label>
                </div>
              ))}
            </div>
          </div>
          <div className="form-group">
            <div className="checkbox-item">
              <input
                type="checkbox"
                className="checkbox"
                checked={filters.low_stock === true}
                onChange={(e) => setFilters(prev => ({ ...prev, low_stock: e.target.checked || undefined }))}
              />
              <label>Show Low Stock Only</label>
            </div>
          </div>
        </div>

        {error && <div className="error">{error}</div>}
        {loading ? (
          <div className="loading">Loading medications...</div>
        ) : (
          <DataTable data={medications} columns={columns} emptyMessage="No medications found" />
        )}
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editingMedication ? 'Edit Medication' : 'Create Medication'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditingMedication(null); resetForm(); }}>×</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  value={formData.category}
                  onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value as 'antibiotics' | 'analgesics' | 'cardiovascular' | 'diabetes' | 'other' }))}
                  required
                >
                  {MEDICATION_CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Unit Price *</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.unit_price}
                  onChange={(e) => setFormData(prev => ({ ...prev, unit_price: Number(e.target.value) }))}
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Stock Quantity *</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.stock_quantity}
                  onChange={(e) => setFormData(prev => ({ ...prev, stock_quantity: Number(e.target.value) }))}
                  min="0"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Minimum Stock Level *</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.min_stock_level}
                  onChange={(e) => setFormData(prev => ({ ...prev, min_stock_level: Number(e.target.value) }))}
                  min="0"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Expiry Date *</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.expiry_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, expiry_date: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Manufacturer</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.manufacturer}
                  onChange={(e) => setFormData(prev => ({ ...prev, manufacturer: e.target.value }))}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); setEditingMedication(null); resetForm(); }}>Cancel</button>
                <button type="submit" className="btn">{editingMedication ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}