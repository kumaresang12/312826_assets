import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_categories, create_category, update_category, delete_category } from '../api-client'
import type { CategoryResponse, CreateCategoryRequest, UpdateCategoryRequest } from '../types'

function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateCategoryRequest>({
    name: '',
    description: '',
    color: '#3b82f6'
  })
  const [editForm, setEditForm] = useState<UpdateCategoryRequest | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await get_categories()
      setCategories(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newCategory = await create_category(createForm)
      setCategories([newCategory, ...categories])
      setShowCreateModal(false)
      setCreateForm({ name: '', description: '', color: '#3b82f6' })
      setToast('Category created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCategory || !editForm) return
    try {
      const updatedCategory = await update_category(editingCategory.id, editForm)
      setCategories(categories.map(cat => cat.id === editingCategory.id ? updatedCategory : cat))
      setShowEditModal(false)
      setEditingCategory(null)
      setEditForm(null)
      setToast('Category updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return
    try {
      setDeleting(id)
      await delete_category(id)
      setCategories(categories.filter(cat => cat.id !== id))
      setToast('Category deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const openEditModal = (category: CategoryResponse) => {
    setEditingCategory(category)
    setEditForm({
      name: category.name,
      description: category.description,
      color: category.color
    })
    setShowEditModal(true)
  }

  const getParentCategory = (parentId: string | null) => {
    if (!parentId) return '-'
    const parent = categories.find(cat => cat.id === parentId)
    return parent ? parent.name : 'Unknown'
  }

  const columns: Column<CategoryResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value, row) => (
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {row.color && <span className="color-dot" style={{ backgroundColor: row.color }}></span>}
          {String(value)}
        </div>
      )
    },
    { 
      key: 'description', 
      header: 'Description',
      render: (value) => String(value || '-')
    },
    {
      key: 'color',
      header: 'Color',
      render: (value) => value ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="color-dot" style={{ backgroundColor: String(value) }}></span>
          {String(value)}
        </div>
      ) : '-'
    },
    {
      key: 'parent_id',
      header: 'Parent Category',
      render: (value) => getParentCategory(value as string | null)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="table-actions">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleDelete(String(value))}
            disabled={deleting === String(value)}
          >
            {deleting === String(value) ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <p className="page-description">Organize your expenses with custom categories</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div style={{ marginBottom: '1.5rem' }}>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Category
        </button>
      </div>

      <DataTable
        data={categories}
        columns={columns}
        loading={loading}
        emptyMessage="No categories found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Category</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({...createForm, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm({...createForm, description: e.target.value || undefined})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Category</label>
                  <select
                    className="form-select"
                    value={createForm.parent_id || ''}
                    onChange={(e) => setCreateForm({...createForm, parent_id: e.target.value || undefined})}
                  >
                    <option value="">No Parent</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <input
                    type="color"
                    className="form-input"
                    value={createForm.color || '#3b82f6'}
                    onChange={(e) => setCreateForm({...createForm, color: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create Category</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Category</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({...editForm, description: e.target.value || undefined})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <input
                    type="color"
                    className="form-input"
                    value={editForm.color || '#3b82f6'}
                    onChange={(e) => setEditForm({...editForm, color: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update Category</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}

export default CategoriesPage