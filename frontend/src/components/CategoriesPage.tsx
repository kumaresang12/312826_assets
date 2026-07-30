import { useState, useEffect, FormEvent } from 'react';
import {
  Plus,
  Edit2,
  ChevronDown,
  ChevronRight,
  ToggleLeft,
  ToggleRight,
  X,
  AlertCircle,
  FolderKanban,
} from 'lucide-react';
import {
  getCategories,
  getSubcategories,
  createCategory,
  updateCategory,
  createSubcategory,
  getSLAPolicies,
} from '../api-client';
import type {
  User,
  Category,
  CategoryCreate,
  CategoryUpdate,
  Subcategory,
  SubcategoryCreate,
  SLAPolicy,
  CategoryStatus,
} from '../types';

interface CategoriesPageProps {
  user: User;
}

export default function CategoriesPage({ user: _user }: CategoriesPageProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [slaPolicies, setSLAPolicies] = useState<SLAPolicy[]>([]);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSubcategoryModal, setShowSubcategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [parentCategoryId, setParentCategoryId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  // Category form state
  const [categoryForm, setCategoryForm] = useState<CategoryCreate>({
    name: '',
    description: '',
    sla_id: null,
    status: 'active',
    display_order: 0,
  });

  // Subcategory form state
  const [subcategoryForm, setSubcategoryForm] = useState<SubcategoryCreate>({
    category_id: '',
    name: '',
    description: '',
    status: 'active',
    display_order: 0,
  });

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [cats, subs, slas] = await Promise.all([
        getCategories(),
        getSubcategories(),
        getSLAPolicies(),
      ]);
      setCategories(cats);
      setSubcategories(subs);
      setSLAPolicies(slas);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load categories');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  };

  const getCategorySubcategories = (categoryId: string) => {
    return subcategories.filter((sub) => sub.category_id === categoryId);
  };

  const handleOpenCategoryModal = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setCategoryForm({
        name: category.name,
        description: category.description || '',
        sla_id: category.sla_id,
        status: category.status,
        display_order: category.display_order,
      });
    } else {
      setEditingCategory(null);
      setCategoryForm({
        name: '',
        description: '',
        sla_id: null,
        status: 'active',
        display_order: categories.length,
      });
    }
    setModalError('');
    setShowCategoryModal(true);
  };

  const handleOpenSubcategoryModal = (categoryId: string) => {
    setParentCategoryId(categoryId);
    const catSubcategories = getCategorySubcategories(categoryId);
    setSubcategoryForm({
      category_id: categoryId,
      name: '',
      description: '',
      status: 'active',
      display_order: catSubcategories.length,
    });
    setModalError('');
    setShowSubcategoryModal(true);
  };

  const handleCloseCategoryModal = () => {
    setShowCategoryModal(false);
    setEditingCategory(null);
    setModalError('');
  };

  const handleCloseSubcategoryModal = () => {
    setShowSubcategoryModal(false);
    setParentCategoryId('');
    setModalError('');
  };

  const handleCategorySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setModalError('');

    try {
      if (editingCategory) {
        const updateData: CategoryUpdate = {
          name: categoryForm.name,
          description: categoryForm.description || null,
          sla_id: categoryForm.sla_id,
          status: categoryForm.status,
          display_order: categoryForm.display_order,
        };
        await updateCategory(editingCategory.id, updateData);
      } else {
        await createCategory(categoryForm);
      }
      handleCloseCategoryModal();
      fetchData();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to save category');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubcategorySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setModalError('');

    try {
      await createSubcategory(subcategoryForm);
      handleCloseSubcategoryModal();
      fetchData();
      // Expand the parent category to show the new subcategory
      setExpandedCategories((prev) => new Set(prev).add(parentCategoryId));
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to create subcategory');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleCategoryStatus = async (category: Category) => {
    const newStatus: CategoryStatus = category.status === 'active' ? 'inactive' : 'active';
    try {
      await updateCategory(category.id, { status: newStatus });
      fetchData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update category status');
    }
  };

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="empty-state">
            <div className="empty-state-icon">
              <AlertCircle size={24} />
            </div>
            <h3 className="empty-state-title">Error Loading Categories</h3>
            <p className="empty-state-description">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <>
      <div className="card">
        <div
          className="card-header"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h2 className="card-title">Categories & Subcategories</h2>
            <p className="card-subtitle">
              Manage service request categories and their subcategories
            </p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => handleOpenCategoryModal()}
          >
            <Plus size={16} />
            Add Category
          </button>
        </div>

        <div className="card-body" style={{ padding: 0 }}>
          {categories.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--spacing-8)' }}>
              <div className="empty-state-icon">
                <FolderKanban size={24} />
              </div>
              <h3 className="empty-state-title">No Categories</h3>
              <p className="empty-state-description">
                Create your first category to organize service requests.
              </p>
              <button
                className="btn btn-primary"
                onClick={() => handleOpenCategoryModal()}
              >
                <Plus size={16} />
                Add Category
              </button>
            </div>
          ) : (
            <div style={{ padding: 'var(--spacing-4)' }}>
              {categories.map((category) => {
                const catSubcategories = getCategorySubcategories(category.id);
                const isExpanded = expandedCategories.has(category.id);
                const slaPolicy = slaPolicies.find((s) => s.id === category.sla_id);

                return (
                  <div
                    key={category.id}
                    style={{
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-lg)',
                      marginBottom: 'var(--spacing-3)',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Category Header */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 'var(--spacing-4)',
                        backgroundColor:
                          category.status === 'active'
                            ? 'var(--color-surface)'
                            : 'var(--color-gray-50)',
                        cursor: 'pointer',
                      }}
                      onClick={() => toggleCategory(category.id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
                        {isExpanded ? (
                          <ChevronDown size={18} />
                        ) : (
                          <ChevronRight size={18} />
                        )}
                        <div>
                          <div
                            style={{
                              fontWeight: 'var(--font-weight-semibold)',
                              color:
                                category.status === 'active'
                                  ? 'var(--color-gray-900)'
                                  : 'var(--color-gray-400)',
                            }}
                          >
                            {category.name}
                          </div>
                          {category.description && (
                            <div
                              style={{
                                fontSize: 'var(--font-size-sm)',
                                color: 'var(--color-gray-500)',
                              }}
                            >
                              {category.description}
                            </div>
                          )}
                          <div
                            style={{
                              fontSize: 'var(--font-size-xs)',
                              color: 'var(--color-gray-400)',
                              marginTop: 'var(--spacing-1)',
                            }}
                          >
                            {catSubcategories.length} subcategories
                            {slaPolicy && ` • SLA: ${slaPolicy.name}`}
                          </div>
                        </div>
                      </div>
                      <div
                        style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span
                          className={`badge ${
                            category.status === 'active'
                              ? 'badge-on-track'
                              : 'badge-closed'
                          }`}
                        >
                          {category.status}
                        </span>
                        <button
                          className="btn btn-icon btn-ghost sm"
                          onClick={() => handleOpenCategoryModal(category)}
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="btn btn-icon btn-ghost sm"
                          onClick={() => handleToggleCategoryStatus(category)}
                          title={category.status === 'active' ? 'Deactivate' : 'Activate'}
                        >
                          {category.status === 'active' ? (
                            <ToggleRight size={18} style={{ color: 'var(--color-success-600)' }} />
                          ) : (
                            <ToggleLeft size={18} style={{ color: 'var(--color-gray-400)' }} />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Subcategories */}
                    {isExpanded && (
                      <div
                        style={{
                          borderTop: '1px solid var(--color-border)',
                          backgroundColor: 'var(--color-gray-50)',
                          padding: 'var(--spacing-3)',
                        }}
                      >
                        {catSubcategories.length === 0 ? (
                          <div
                            style={{
                              textAlign: 'center',
                              padding: 'var(--spacing-4)',
                              color: 'var(--color-gray-500)',
                              fontSize: 'var(--font-size-sm)',
                            }}
                          >
                            No subcategories yet
                          </div>
                        ) : (
                          catSubcategories.map((sub) => (
                            <div
                              key={sub.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: 'var(--spacing-3) var(--spacing-4)',
                                marginLeft: 'var(--spacing-6)',
                                backgroundColor: 'var(--color-surface)',
                                borderRadius: 'var(--radius-md)',
                                marginBottom: 'var(--spacing-2)',
                              }}
                            >
                              <div>
                                <div
                                  style={{
                                    fontSize: 'var(--font-size-sm)',
                                    fontWeight: 'var(--font-weight-medium)',
                                    color:
                                      sub.status === 'active'
                                        ? 'var(--color-gray-800)'
                                        : 'var(--color-gray-400)',
                                  }}
                                >
                                  {sub.name}
                                </div>
                                {sub.description && (
                                  <div
                                    style={{
                                      fontSize: 'var(--font-size-xs)',
                                      color: 'var(--color-gray-500)',
                                    }}
                                  >
                                    {sub.description}
                                  </div>
                                )}
                              </div>
                              <span
                                className={`badge ${
                                  sub.status === 'active'
                                    ? 'badge-on-track'
                                    : 'badge-closed'
                                }`}
                                style={{ fontSize: 'var(--font-size-xs)' }}
                              >
                                {sub.status}
                              </span>
                            </div>
                          ))
                        )}
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ marginLeft: 'var(--spacing-6)', marginTop: 'var(--spacing-2)' }}
                          onClick={() => handleOpenSubcategoryModal(category.id)}
                        >
                          <Plus size={14} />
                          Add Subcategory
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Category Modal */}
      {showCategoryModal && (
        <div className="modal-overlay" onClick={handleCloseCategoryModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingCategory ? 'Edit Category' : 'Add New Category'}
              </h3>
              <button className="modal-close" onClick={handleCloseCategoryModal}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCategorySubmit}>
              <div className="modal-body">
                {modalError && (
                  <div className="login-error" style={{ marginBottom: 'var(--spacing-4)' }}>
                    <AlertCircle size={16} />
                    {modalError}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={categoryForm.name}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={categoryForm.description || ''}
                    onChange={(e) =>
                      setCategoryForm({
                        ...categoryForm,
                        description: e.target.value,
                      })
                    }
                    rows={3}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">SLA Policy</label>
                  <select
                    className="form-select"
                    value={categoryForm.sla_id || ''}
                    onChange={(e) =>
                      setCategoryForm({
                        ...categoryForm,
                        sla_id: e.target.value || null,
                      })
                    }
                  >
                    <option value="">No SLA Policy</option>
                    {slaPolicies.map((sla) => (
                      <option key={sla.id} value={sla.id}>
                        {sla.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCloseCategoryModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? 'Saving...'
                    : editingCategory
                    ? 'Update'
                    : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subcategory Modal */}
      {showSubcategoryModal && (
        <div className="modal-overlay" onClick={handleCloseSubcategoryModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Subcategory</h3>
              <button className="modal-close" onClick={handleCloseSubcategoryModal}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubcategorySubmit}>
              <div className="modal-body">
                {modalError && (
                  <div className="login-error" style={{ marginBottom: 'var(--spacing-4)' }}>
                    <AlertCircle size={16} />
                    {modalError}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={subcategoryForm.name}
                    onChange={(e) =>
                      setSubcategoryForm({
                        ...subcategoryForm,
                        name: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={subcategoryForm.description || ''}
                    onChange={(e) =>
                      setSubcategoryForm({
                        ...subcategoryForm,
                        description: e.target.value,
                      })
                    }
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCloseSubcategoryModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
