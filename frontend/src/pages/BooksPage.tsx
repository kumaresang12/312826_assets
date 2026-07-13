import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_books, create_book, update_book, delete_book, get_authors } from '../api-client'
import { GENRE_OPTIONS } from '../types'
import type { BookResponse, BookListParams, CreateBookRequest, UpdateBookRequest, AuthorResponse } from '../types'

function BooksPage() {
  const [books, setBooks] = useState<BookResponse[]>([])
  const [authors, setAuthors] = useState<AuthorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<BookListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingBook, setEditingBook] = useState<BookResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateBookRequest>({
    title: '',
    isbn: '',
    author_id: '',
    genre: 'fiction',
    language: '',
    publication_date: '',
    pages: undefined,
    description: '',
    is_published: false
  })
  const [editForm, setEditForm] = useState<UpdateBookRequest>({})
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const loadBooks = async () => {
    try {
      setLoading(true)
      const response = await get_books(filters)
      setBooks(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadAuthors = async () => {
    try {
      const response = await get_authors({ is_active: true })
      setAuthors(response.items)
    } catch (err) {
      console.error('Failed to load authors:', err)
    }
  }

  useEffect(() => {
    loadBooks()
  }, [filters])

  useEffect(() => {
    loadAuthors()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const getAuthorName = (authorId: string) => {
    const author = authors.find(a => a.id === authorId)
    return author ? author.name : 'Unknown Author'
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newBook = await create_book(createForm)
      setBooks(prev => [newBook, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        title: '',
        isbn: '',
        author_id: '',
        genre: 'fiction',
        language: '',
        publication_date: '',
        pages: undefined,
        description: '',
        is_published: false
      })
      setToast('Book created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingBook) return
    
    setSubmitting(true)
    try {
      const updatedBook = await update_book(editingBook.id, editForm)
      setBooks(prev => prev.map(b => b.id === updatedBook.id ? updatedBook : b))
      setShowEditModal(false)
      setEditingBook(null)
      setEditForm({})
      setToast('Book updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (book: BookResponse) => {
    if (!window.confirm(`Delete book "${book.title}"?`)) return
    
    try {
      await delete_book(book.id)
      setBooks(prev => prev.filter(b => b.id !== book.id))
      setToast('Book deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (book: BookResponse) => {
    setEditingBook(book)
    setEditForm({
      title: book.title,
      isbn: book.isbn,
      publication_date: book.publication_date,
      pages: book.pages,
      genre: book.genre,
      description: book.description,
      language: book.language,
      is_published: book.is_published
    })
    setShowEditModal(true)
  }

  const columns: Column<BookResponse>[] = [
    { key: 'title', header: 'Title' },
    {
      key: 'author_id',
      header: 'Author',
      render: (value) => getAuthorName(value as string)
    },
    { key: 'isbn', header: 'ISBN' },
    {
      key: 'genre',
      header: 'Genre',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {value}
        </span>
      )
    },
    { key: 'language', header: 'Language' },
    { key: 'pages', header: 'Pages' },
    {
      key: 'publication_date',
      header: 'Published',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : '-'
    },
    {
      key: 'is_published',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${value ? 'badge-info' : 'badge-secondary'}`}>
          {value ? 'Published' : 'Draft'}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-outline"
            onClick={() => navigate(`/books/${row.id}`)}
          >
            View Details
          </button>
          <button
            className="action-btn"
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button
            className="action-btn danger"
            onClick={() => handleDelete(row)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Books</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Book
        </button>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by title..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Genre</label>
          <select
            className="form-input"
            value={filters.genre || ''}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              genre: e.target.value === '' ? undefined : e.target.value as any
            }))}
          >
            <option value="">All</option>
            {GENRE_OPTIONS.map(genre => (
              <option key={genre} value={genre}>{genre}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Language</label>
          <input
            type="text"
            className="form-input"
            placeholder="Filter by language..."
            value={filters.language || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, language: e.target.value }))}
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-input"
            value={filters.is_published === undefined ? '' : String(filters.is_published)}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              is_published: e.target.value === '' ? undefined : e.target.value === 'true'
            }))}
          >
            <option value="">All</option>
            <option value="true">Published</option>
            <option value="false">Draft</option>
          </select>
        </div>
        
        <button
          className="btn btn-outline"
          onClick={() => loadBooks()}
          title="Refresh"
        >
          🔄
        </button>
      </div>

      <DataTable
        data={books}
        columns={columns}
        loading={loading}
        emptyMessage="No books found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Book</h3>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Title *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.title}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">ISBN *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.isbn}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, isbn: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Author *</label>
                    <select
                      className="form-input"
                      value={createForm.author_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, author_id: e.target.value }))}
                      required
                    >
                      <option value="">Select Author</option>
                      {authors.map(author => (
                        <option key={author.id} value={author.id}>{author.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Genre *</label>
                    <select
                      className="form-input"
                      value={createForm.genre}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, genre: e.target.value as any }))}
                      required
                    >
                      {GENRE_OPTIONS.map(genre => (
                        <option key={genre} value={genre}>{genre}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Language *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.language}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, language: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Publication Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={createForm.publication_date || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, publication_date: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Pages</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.pages || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, pages: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={createForm.is_published}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, is_published: e.target.checked }))}
                    />
                    {' '}Published
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingBook && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Book</h3>
              <button
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.title || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">ISBN</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.isbn || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, isbn: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Genre</label>
                    <select
                      className="form-input"
                      value={editForm.genre || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, genre: e.target.value as any }))}
                    >
                      <option value="">Select Genre</option>
                      {GENRE_OPTIONS.map(genre => (
                        <option key={genre} value={genre}>{genre}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Language</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.language || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, language: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Publication Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.publication_date || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, publication_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pages</label>
                    <input
                      type="number"
                      className="form-input"
                      value={editForm.pages || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, pages: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={editForm.is_published ?? false}
                      onChange={(e) => setEditForm(prev => ({ ...prev, is_published: e.target.checked }))}
                    />
                    {' '}Published
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default BooksPage