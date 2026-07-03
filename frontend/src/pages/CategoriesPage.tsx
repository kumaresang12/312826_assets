import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_categories, create_category, update_category, delete_category } from '../api-client'
import type { Category, CategoryCreate, CategoryUpdate } from '../types'

function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<CategoryCreate>({
    name: '',
    description: '',
    parent_id: null
  })

  const loadData = async () => {
    try {
      const response = await get_categories()
      setCategories(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreate = async () => {
    try {
      await create_category(form)
      setToast('Category created successfully')
      setShowModal(false)
      resetForm()
      loadData()
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (category: Category) => {
    setEditingCategory(category)
    setForm({
      name: category.name,
      description: category.description,
      parent_id: category.parent_id
    })
    setShowModal(true)
  }

  const handleUpdate = async () => {
    if (!editingCategory) return
    try {
      await update_category(editingCategory.id, form)
      setToast('Category updated successfully')
      setShowModal(false)
      setEditingCategory(null)
      resetForm()
      loadData()
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return
    try {
      await delete_category(id)
      setToast('Category deleted successfully')
      loadData()
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      parent_id: null
    })
  }

  const openCreateModal = () => {
    setEditingCategory(null)
    resetForm()
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingCategory(null)
    resetForm()
  }

  const getParentCategoryName = (parentId: string | null) => {
    if (!parentId) return 'None'
    const parent = categories.find(c => c.id === parentId)
    return parent?.name || 'Unknown'
  }

  const columns: Column<Category>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description' },
    {
      key: 'parent_id',
      header: 'Parent Category',
      render: (value) => getParentCategoryName(value as string | null)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Category
        </button>
      </div>

      <DataTable 
        data={categories} 
        columns={columns} 
        loading={loading}
        emptyMessage="No categories found"
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingCategory ? 'Edit Category' : 'Create Category'}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({...form, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Category</label>
                  <select
                    className="form-select"
                    value={form.parent_id || ''}
                    onChange={(e) => setForm({...form, parent_id: e.target.value || null})}
                  >
                    <option value="">None</option>
                    {categories
                      .filter(c => editingCategory ? c.id !== editingCategory.id : true)
                      .map(category => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="form-group" style={{gridColumn: '1 / -1'}}>
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    value={form.description || ''}
                    onChange={(e) => setForm({...form, description: e.target.value})}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={editingCategory ? handleUpdate : handleCreate}
              >
                {editingCategory ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default CategoriesPage