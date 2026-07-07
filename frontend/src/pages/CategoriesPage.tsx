import React, { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import {
  list_categories,
  create_category,
  update_category,
  delete_category
} from '../api-client';
import type { CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest } from '../types';

const CategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState<CategoryResponse | null>(null);
  const [formData, setFormData] = useState<CategoryCreateRequest>({
    name: '',
    description: null,
    color_code: '#6B7280'
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_categories();
      setCategories(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_category(formData);
      showToast('Category created successfully', 'success');
      setShowCreateModal(false);
      resetForm();
      loadData();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSubmitting(true);
    try {
      const updateData: CategoryUpdateRequest = {
        name: formData.name,
        description: formData.description,
        color_code: formData.color_code
      };
      await update_category(editingItem.id, updateData);
      showToast('Category updated successfully', 'success');
      setShowEditModal(false);
      setEditingItem(null);
      resetForm();
      loadData();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: CategoryResponse) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await delete_category(item.id);
      showToast('Category deleted', 'success');
      loadData();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const openEditModal = (item: CategoryResponse) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description,
      color_code: item.color_code
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: null,
      color_code: '#6B7280'
    });
  };

  const columns: Column<CategoryResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'color_code',
      header: 'Color',
      render: val => (
        <span className="color-swatch" style={{ backgroundColor: val as string }} />
      )
    },
    {
      key: 'description',
      header: 'Description',
      render: val => val ? String(val) : '-'
    },
    { key: 'work_item_count', header: 'Work Items' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-ghost btn-icon" onClick={() => openEditModal(row)} title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </button>
          <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(row)} title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Categories</h2>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowCreateModal(true); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Category
        </button>
      </div>
      <DataTable<CategoryResponse>
        data={categories}
        columns={columns}
        loading={loading}
        emptyMessage="No categories yet."
      />
      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingItem(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{showEditModal ? 'Edit Category' : 'Create Category'}</h3>
              <button className="modal-close" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingItem(null); }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <form onSubmit={showEditModal ? handleEditSubmit : handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.name}
                    onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={e => setFormData(prev => ({ ...prev, description: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
                    <input
                      type="color"
                      className="form-color"
                      value={formData.color_code}
                      onChange={e => setFormData(prev => ({ ...prev, color_code: e.target.value }))}
                    />
                    <input
                      type="text"
                      className="form-input"
                      value={formData.color_code}
                      onChange={e => setFormData(prev => ({ ...prev, color_code: e.target.value }))}
                      pattern="^#[0-9A-Fa-f]{6}$"
                      placeholder="#6B7280"
                      style={{ width: '100px' }}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingItem(null); }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (showEditModal ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
    </div>
  );
};

export default CategoriesPage;