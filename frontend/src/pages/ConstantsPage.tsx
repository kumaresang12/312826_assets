import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_constants, create_constant, update_constant, delete_constant } from '../api-client'
import type { Constant, ConstantCreate, ConstantUpdate, Category } from '../types'
import { CATEGORY_OPTIONS } from '../types'

function ConstantsPage() {
  const navigate = useNavigate();
  const [constants, setConstants] = useState<Constant[]>([]);
  const [filteredConstants, setFilteredConstants] = useState<Constant[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingConstant, setEditingConstant] = useState<Constant | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [formData, setFormData] = useState<ConstantCreate>({
    name: '',
    symbol: '',
    value: 0,
    description: '',
    category: 'custom'
  });

  useEffect(() => {
    loadConstants();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    filterConstants();
  }, [constants, searchQuery, categoryFilter]);

  const loadConstants = async () => {
    setLoading(true);
    try {
      const data = await get_constants();
      setConstants(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const filterConstants = () => {
    let filtered = constants;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(c => 
        c.name.toLowerCase().includes(query) ||
        c.symbol.toLowerCase().includes(query) ||
        c.description.toLowerCase().includes(query)
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter(c => c.category === categoryFilter);
    }

    setFilteredConstants(filtered);
  };

  const openCreateModal = () => {
    setFormData({
      name: '',
      symbol: '',
      value: 0,
      description: '',
      category: 'custom'
    });
    setShowCreateModal(true);
  };

  const openEditModal = (constant: Constant) => {
    setFormData({
      name: constant.name,
      symbol: constant.symbol,
      value: constant.value,
      description: constant.description,
      category: constant.category
    });
    setEditingConstant(constant);
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingConstant(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      if (editingConstant) {
        await update_constant(editingConstant.id, formData);
        setToast('Constant updated');
      } else {
        await create_constant(formData);
        setToast('Constant created');
      }
      closeModal();
      await loadConstants();
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (constant: Constant) => {
    if (!constant.is_custom) {
      setToast('Cannot delete built-in constants');
      return;
    }

    if (!window.confirm(`Delete constant "${constant.name}"?`)) return;

    setLoading(true);
    try {
      await delete_constant(constant.id);
      setToast('Constant deleted');
      await loadConstants();
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const insertConstant = (constant: Constant) => {
    navigate('/', { state: { constant: constant.symbol } });
  };

  const copyValue = async (value: number) => {
    try {
      await navigator.clipboard.writeText(String(value));
      setToast('Value copied to clipboard');
    } catch {
      setToast('Failed to copy value');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mathematical Constants</h1>
        <p className="page-description">Manage built-in and custom mathematical constants</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search constants..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Category</label>
              <select
                className="form-select"
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
              >
                <option value="all">All Categories</option>
                {CATEGORY_OPTIONS.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <button className="button primary" onClick={openCreateModal}>
              + Add Constant
            </button>
          </div>
        </div>

        <div className="card-content">
          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
            </div>
          ) : filteredConstants.length === 0 ? (
            <div className="empty-state">
              <p>No constants found</p>
            </div>
          ) : (
            filteredConstants.map(constant => (
              <div 
                key={constant.id} 
                className="constant-row"
                onClick={() => insertConstant(constant)}
              >
                <div className="constant-symbol">{constant.symbol}</div>
                <div className="constant-info">
                  <div className="constant-name">{constant.name}</div>
                  <div className="constant-description">{constant.description}</div>
                  <span className={`badge ${constant.category}`}>{constant.category}</span>
                </div>
                <div 
                  className="constant-value"
                  onClick={(e) => {
                    e.stopPropagation();
                    copyValue(constant.value);
                  }}
                >
                  {constant.value}
                </div>
                {constant.is_custom && (
                  <div className="constant-actions">
                    <button
                      className="icon-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditModal(constant);
                      }}
                    >
                      ✏️
                    </button>
                    <button
                      className="icon-button danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(constant);
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {(showCreateModal || editingConstant) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingConstant ? 'Edit Constant' : 'Create Constant'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    required
                    maxLength={50}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Symbol</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.symbol}
                    onChange={e => setFormData(prev => ({ ...prev, symbol: e.target.value }))}
                    required
                    maxLength={10}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Value</label>
                  <input
                    type="number"
                    step="any"
                    className="form-input"
                    value={formData.value}
                    onChange={e => setFormData(prev => ({ ...prev, value: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={formData.category}
                    onChange={e => setFormData(prev => ({ ...prev, category: e.target.value as Category }))}
                  >
                    {CATEGORY_OPTIONS.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.description}
                    onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    required
                    maxLength={200}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="button secondary" onClick={closeModal}>
                    Cancel
                  </button>
                  <button type="submit" className="button primary" disabled={loading}>
                    {loading ? 'Saving...' : editingConstant ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default ConstantsPage