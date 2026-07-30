import { useState, useEffect } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  Tag,
  GripVertical
} from 'lucide-react';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../api-client';
import type { Category, CategoryCreate, CategoryUpdate, Priority } from '../types';

const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'critical'];

interface CategoryFormData {
  name: string;
  description: string;
  parent_id: string;
  icon: string;
  color: string;
  is_active: boolean;
  default_priority: Priority | '';
}

const initialFormData: CategoryFormData = {
  name: '',
  description: '',
  parent_id: '',
  icon: '',
  color: '#3B82F6',
  is_active: true,
  default_priority: '',
};

export default function SettingsCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState<CategoryFormData>(initialFormData);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState<Category | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    setLoading(true);
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (error) {
      console.error('Failed to load categories:', error);
    } finally {
      setLoading(false);
    }
  }

  const parentCategories = categories.filter(c => !c.parent_id);

  function getCategoryWithChildren(parentId: string | null): Category[] {
    return categories
      .filter(c => c.parent_id === parentId)
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  function openCreateModal(parentId?: string) {
    setEditingCategory(null);
    setFormData({ ...initialFormData, parent_id: parentId || '' });
    setFormError('');
    setShowModal(true);
  }

  function openEditModal(category: Category) {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      parent_id: category.parent_id || '',
      icon: category.icon || '',
      color: category.color || '#3B82F6',
      is_active: category.is_active,
      default_priority: category.default_priority || '',
    });
    setFormError('');
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    if (!formData.name) {
      setFormError('Please provide a category name');
      return;
    }

    setSubmitting(true);
    try {
      if (editingCategory) {
        const updateData: CategoryUpdate = {
          name: formData.name,
          description: formData.description || undefined,
          parent_id: formData.parent_id || undefined,
          icon: formData.icon || undefined,
          color: formData.color || undefined,
          is_active: formData.is_active,
          default_priority: formData.default_priority || undefined,
        };
        await updateCategory(editingCategory.id, updateData);
      } else {
        const createData: CategoryCreate = {
          name: formData.name,
          description: formData.description || undefined,
          parent_id: formData.parent_id || undefined,
          icon: formData.icon || undefined,
          color: formData.color || undefined,
          is_active: formData.is_active,
          default_priority: formData.default_priority || undefined,
        };
        await createCategory(createData);
      }
      setShowModal(false);
      loadCategories();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Failed to save category');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteConfirm) return;

    try {
      await deleteCategory(deleteConfirm.id);
      setDeleteConfirm(null);
      loadCategories();
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  }

  function CategoryRow({ category, depth = 0 }: { category: Category; depth?: number }) {
    const children = getCategoryWithChildren(category.id);

    return (
      <>
        <tr>
          <td style={{ paddingLeft: `${16 + depth * 24}px` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <GripVertical size={16} style={{ color: 'var(--color-text-tertiary)', cursor: 'grab' }} />
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: category.color || 'var(--color-primary-500)',
                }}
              />
              <span style={{ fontWeight: depth === 0 ? 500 : 400 }}>{category.name}</span>
            </div>
          </td>
          <td>{category.description || '-'}</td>
          <td>
            {category.default_priority ? (
              <span className={`priority-badge ${category.default_priority}`}>{category.default_priority}</span>
            ) : '-'}
          </td>
          <td>
            <span className={`badge ${category.is_active ? 'badge-success' : 'badge-gray'}`}>
              {category.is_active ? 'Active' : 'Inactive'}
            </span>
          </td>
          <td>
            <div style={{ display: 'flex', gap: '8px' }}>
              {depth === 0 && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => openCreateModal(category.id)}
                  title="Add Subcategory"
                >
                  <Plus size={16} />
                </button>
              )}
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => openEditModal(category)}
                title="Edit"
              >
                <Edit2 size={16} />
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setDeleteConfirm(category)}
                title="Delete"
                style={{ color: 'var(--color-error-600)' }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </td>
        </tr>
        {children.map(child => (
          <CategoryRow key={child.id} category={child} depth={depth + 1} />
        ))}
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Categories</h1>
            <p className="page-subtitle">Organize service requests by category</p>
          </div>
          <button className="btn btn-primary" onClick={() => openCreateModal()}>
            <Plus size={18} />
            Add Category
          </button>
        </div>
      </div>

      {/* Categories List */}
      <div className="card">
        {loading ? (
          <div className="loading-overlay">
            <div className="spinner" />
          </div>
        ) : parentCategories.length === 0 ? (
          <div className="empty-state">
            <Tag size={48} />
            <p className="empty-state-title">No categories defined</p>
            <p className="empty-state-description">Create categories to organize service requests.</p>
            <button className="btn btn-primary" onClick={() => openCreateModal()}>Create Category</button>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Default Priority</th>
                  <th>Status</th>
                  <th style={{ width: '140px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {parentCategories.sort((a, b) => a.sort_order - b.sort_order).map(cat => (
                  <CategoryRow key={cat.id} category={cat} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-overlay open" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingCategory ? 'Edit Category' : formData.parent_id ? 'Add Subcategory' : 'Add Category'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && (
                  <div className="toast error" style={{ marginBottom: '16px' }}>
                    <AlertCircle size={20} />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label required">Category Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., IT Support"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe this category"
                    rows={2}
                  />
                </div>

                {!formData.parent_id && !editingCategory?.parent_id && (
                  <div className="form-group">
                    <label className="form-label">Parent Category</label>
                    <select
                      className="form-select"
                      value={formData.parent_id}
                      onChange={(e) => setFormData({ ...formData, parent_id: e.target.value })}
                    >
                      <option value="">None (top-level category)</option>
                      {parentCategories
                        .filter(c => c.id !== editingCategory?.id)
                        .map(cat => (
                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                    </select>
                  </div>
                )}

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Color</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="color"
                        value={formData.color}
                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                        style={{ width: '40px', height: '40px', border: 'none', cursor: 'pointer' }}
                      />
                      <input
                        type="text"
                        className="form-input"
                        value={formData.color}
                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                        style={{ flex: 1 }}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Default Priority</label>
                    <select
                      className="form-select"
                      value={formData.default_priority}
                      onChange={(e) => setFormData({ ...formData, default_priority: e.target.value as Priority | '' })}
                    >
                      <option value="">None</option>
                      {PRIORITIES.map(p => (
                        <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="toggle-row">
                  <div>
                    <span className="toggle-label">Active</span>
                    <div className="toggle-description">Category is available for selection</div>
                  </div>
                  <div
                    className={`toggle-switch ${formData.is_active ? 'on' : ''}`}
                    onClick={() => setFormData({ ...formData, is_active: !formData.is_active })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <div className="spinner" /> : editingCategory ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay open" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Delete Category</h3>
              <button className="modal-close" onClick={() => setDeleteConfirm(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p>
                Are you sure you want to delete <strong>{deleteConfirm.name}</strong>?
                {getCategoryWithChildren(deleteConfirm.id).length > 0 && (
                  <span style={{ color: 'var(--color-error-600)', display: 'block', marginTop: '8px' }}>
                    This category has subcategories that will also be deleted.
                  </span>
                )}
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
