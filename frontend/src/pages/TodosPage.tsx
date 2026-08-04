import { useState, useEffect } from 'react'
import { get_todos, create_todo, update_todo, delete_todo, get_categories } from '../api-client'
import type { TodoResponse, TodoCreateRequest, CategoryResponse, TodoListParams } from '../types'

export default function TodosPage() {
  const [todos, setTodos] = useState<TodoResponse[]>([])
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<TodoListParams>({})
  const [newTodo, setNewTodo] = useState<TodoCreateRequest>({ text: '', category_id: null })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const [deletedTodo, setDeletedTodo] = useState<TodoResponse | null>(null)
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadTodos = async (params: TodoListParams = {}) => {
    try {
      setError(null)
      const data = await get_todos(params)
      setTodos(data)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const loadCategories = async () => {
    try {
      const data = await get_categories()
      setCategories(data)
    } catch (err) {
      console.error('Failed to load categories:', err)
    }
  }

  const loadData = async () => {
    try {
      setLoading(true)
      await Promise.all([loadTodos(filters), loadCategories()])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    loadTodos(filters)
  }, [filters])

  const handleCreateTodo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTodo.text.trim()) return

    try {
      const created = await create_todo(newTodo)
      setTodos([created, ...todos])
      setNewTodo({ text: '', category_id: null })
      setToast('Todo created successfully!')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 5000)
    }
  }

  const handleToggleComplete = async (todo: TodoResponse) => {
    try {
      const updated = await update_todo(todo.id, { completed: !todo.completed })
      setTodos(todos.map(t => t.id === todo.id ? updated : t))
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 5000)
    }
  }

  const handleEditStart = (todo: TodoResponse) => {
    setEditingId(todo.id)
    setEditText(todo.text)
  }

  const handleEditSave = async (id: string) => {
    if (!editText.trim()) return

    try {
      const updated = await update_todo(id, { text: editText })
      setTodos(todos.map(t => t.id === id ? updated : t))
      setEditingId(null)
      setEditText('')
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 5000)
    }
  }

  const handleEditCancel = () => {
    setEditingId(null)
    setEditText('')
  }

  const handleDelete = async (todo: TodoResponse) => {
    if (!window.confirm('Are you sure you want to delete this todo?')) return

    try {
      await delete_todo(todo.id)
      setTodos(todos.filter(t => t.id !== todo.id))
      setDeletedTodo(todo)
      setToast('Todo deleted. Click undo to restore.')
      setTimeout(() => {
        setToast(null)
        setDeletedTodo(null)
      }, 5000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 5000)
    }
  }

  const handleUndo = async () => {
    if (!deletedTodo) return

    try {
      const restored = await create_todo({
        text: deletedTodo.text,
        category_id: deletedTodo.category_id
      })
      setTodos([restored, ...todos])
      setDeletedTodo(null)
      setToast('Todo restored!')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 5000)
    }
  }

  const handleSearchChange = (value: string) => {
    if (searchTimeout) clearTimeout(searchTimeout)
    
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value || undefined })
    }, 300)
    
    setSearchTimeout(timeout)
  }

  const getCategoryColorClass = (color: string | null) => {
    if (!color) return 'bg-gray-100 text-gray-800'
    switch (color) {
      case 'blue': return 'bg-blue-100 text-blue-800'
      case 'green': return 'bg-green-100 text-green-800'
      case 'red': return 'bg-red-100 text-red-800'
      case 'yellow': return 'bg-yellow-100 text-yellow-800'
      case 'purple': return 'bg-purple-100 text-purple-800'
      case 'gray': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Todos</h1>
          <p className="page-subtitle">Manage your tasks</p>
        </div>
        <div className="loading">Loading todos...</div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Todos</h1>
        <p className="page-subtitle">Manage your tasks</p>
      </div>

      {error && (
        <div className="error">Error: {error}</div>
      )}

      <div className="create-todo">
        <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem', fontWeight: '600' }}>Add New Todo</h3>
        <form onSubmit={handleCreateTodo} className="create-form">
          <div className="form-group">
            <label className="label">Task</label>
            <input
              type="text"
              className="input"
              value={newTodo.text}
              onChange={(e) => setNewTodo({ ...newTodo, text: e.target.value })}
              placeholder="Enter your task..."
              maxLength={500}
              required
            />
          </div>
          <div className="form-group">
            <label className="label">Category</label>
            <select
              className="select"
              value={newTodo.category_id || ''}
              onChange={(e) => setNewTodo({ ...newTodo, category_id: e.target.value || null })}
            >
              <option value="">No category</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="button">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Todo
          </button>
        </form>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="select"
            value={filters.category_id || ''}
            onChange={(e) => setFilters({ ...filters, category_id: e.target.value || undefined })}
          >
            <option value="">All categories</option>
            {categories.map(category => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.completed === undefined ? 'all' : filters.completed ? 'completed' : 'pending'}
            onChange={(e) => {
              const value = e.target.value
              setFilters({ 
                ...filters, 
                completed: value === 'all' ? undefined : value === 'completed'
              })
            }}
          >
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search todos..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        {todos.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-text">No todos yet</div>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Add your first todo using the form above
            </p>
          </div>
        ) : (
          <div>
            {todos.map(todo => (
              <div key={todo.id} className="todo-item">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={todo.completed}
                  onChange={() => handleToggleComplete(todo)}
                />
                
                {editingId === todo.id ? (
                  <input
                    type="text"
                    className="todo-text editing"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onBlur={() => handleEditSave(todo.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleEditSave(todo.id)
                      if (e.key === 'Escape') handleEditCancel()
                    }}
                    autoFocus
                  />
                ) : (
                  <div
                    className={`todo-text ${todo.completed ? 'completed' : ''}`}
                    onClick={() => handleEditStart(todo)}
                    style={{ cursor: 'pointer' }}
                  >
                    {todo.text}
                  </div>
                )}

                {todo.category_name && (
                  <span className={`category-pill ${getCategoryColorClass(todo.category_color)}`}>
                    {todo.category_name}
                  </span>
                )}

                <div className="actions">
                  <button
                    className="action-btn edit-btn"
                    onClick={() => handleEditStart(todo)}
                    title="Edit"
                  >
                    <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    className="action-btn delete-btn"
                    onClick={() => handleDelete(todo)}
                    title="Delete"
                  >
                    <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && (
        <div className="toast">
          {toast}
          {deletedTodo && (
            <button className="button button-sm" onClick={handleUndo}>
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  )
}