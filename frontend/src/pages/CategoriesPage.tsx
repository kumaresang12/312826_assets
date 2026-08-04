import { useState, useEffect } from 'react'
import { get_categories, create_category, update_category, delete_category } from '../api-client'
import type { CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest, Color } from '../types'
import { COLOR_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null)
  const [form, setForm] = useState<CategoryCreateRequest>({ name: '', color: 'blue' })
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const loadCategories = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_categories()
      setCategories(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
  }, [])

  const handleCreate = () => {
    setEditingCategory(null)
    setForm({ name: '', color: 'blue' })
    setShowModal(true)
  }

  const handleEdit = (category: CategoryResponse) => {
    setEditingCategory(category)
    setForm({ name: category.name, color: category.color })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return

    try {
      setSubmitting(true)
      if (editingCategory) {
        const updated = await update_category(editingCategory.id, form as CategoryUpdateRequest)
        setCategories(categories.map(c => c.id === editingCategory.id ? updated : c))
        setToast('Category updated successfully!')
      } else {
        const created = await create_category(form)
        setCategories([...categories, created])
        setToast('Category created successfully!')
      }
      setShowModal(false)
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 5000)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (category: CategoryResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${category.name}"?`)) return

    try {
      await delete_category(category.id)
      setCategories(categories.filter(c => c.id !== category.id))
      setToast('Category deleted successfully!')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 5000)
    }
  }

  const getColorDotClass = (color: Color) => {
    return `color-${color}`
  }

  const columns: Column<CategoryResponse>[] = [
    {
      key: 'color',
      header: 'Color',
      render: (value) => (
        <div className={`color-dot ${getColorDotClass(value as Color)}`}></div>
      )
    },
    {
      key: 'name',
      header: 'Name',
      render: (value) => <span style={{ fontWeight: '500' }}>{String(value)}</span>
    },
    {
      key: 'todo_count',
      header: 'Todos',
      render: (value) => <span>{String(value)} tasks</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="action-btn edit-btn"
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            className="action-btn delete-btn"
            onClick={() => handleDelete(row)}
            title="Delete"
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">Organize your todos with categories</p>
        </div>
        <div className="loading">Loading categories...</div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div>
            <h1 className="page-title">Categories</h1>
            <p className="page-subtitle">Organize your todos with categories</p>
          </div>
          <button className="button" onClick={handleCreate}>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Category
          </button>
        </div>
      </div>

      {error && (
        <div className="error">Error: {error}</div>
      )}

      <div className="card">
        <DataTable
          data={categories}
          columns={columns}
          emptyMessage="No categories found. Create your first category to organize your todos."
        />
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCategory ? 'Edit Category' : 'Create Category'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="label">Name</label>
                  <input
                    type="text"
                    className="input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Enter category name"
                    maxLength={100}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="label">Color</label>
                  <select
                    className="select"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value as Color })}
                  >
                    {COLOR_OPTIONS.map(color => (
                      <option key={color} value={color}>
                        {color.charAt(0).toUpperCase() + color.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="button"
                  disabled={submitting || !form.name.trim()}
                >
                  {submitting ? 'Saving...' : editingCategory ? 'Update' : 'Create'}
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