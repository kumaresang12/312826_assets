import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type { CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest } from '../types'
import { get_categories, create_category, update_category, delete_category } from '../api-client'

function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [filteredCategories, setFilteredCategories] = useState<CategoryResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null)
  const [createForm, setCreateForm] = useState<CategoryCreateRequest>({
    name: '',
    description: ''
  })
  const [editForm, setEditForm] = useState<CategoryUpdateRequest>({
    name: '',
    description: ''
  })
  const [toast, setToast] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_categories()
      setCategories(data)
      setFilteredCategories(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  useEffect(() => {
    const filtered = categories.filter(category =>
      category.name.toLowerCase().includes(search.toLowerCase())
    )
    setFilteredCategories(filtered)
  }, [search, categories])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_category(createForm)
      setShowCreateModal(false)
      setCreateForm({ name: '', description: '' })
      setToast('Category created successfully')
      loadData()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCategory) return
    try {
      await update_category(editingCategory.id, editForm)
      setShowEditModal(false)
      setEditingCategory(null)
      setToast('Category updated successfully')
      loadData()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const handleEdit = (category: CategoryResponse) => {
    setEditingCategory(category)
    setEditForm({
      name: category.name,
      description: category.description || ''
    })
    setShowEditModal(true)
  }

  const handleDelete = async (category: CategoryResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${category.name}"?`)) return
    try {
      await delete_category(category.id)
      setToast('Category deleted successfully')
      loadData()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const columns: Column<CategoryResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description' },
    { key: 'product_count', header: 'Products' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, category) => (
        <div className="actions">
          <button 
            className="btn btn-primary btn-sm"
            onClick={() => handleEdit(category)}
          >
            Edit
          </button>
          <button 
            className="btn btn-danger btn-sm"
            onClick={() => handleDelete(category)}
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
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Category
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="filters">
        <input
          type="text"
          placeholder="Search categories..."
          className="filter-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <DataTable
        data={filteredCategories}
        columns={columns}
        loading={loading}
        emptyMessage="No categories found. Create your first category!"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Create Category</h2>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingCategory && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Edit Category</h2>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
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