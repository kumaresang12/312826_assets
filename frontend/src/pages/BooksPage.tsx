import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_books, create_book, update_book, delete_book } from '../api-client'
import type { BookResponse, BookRequest, BookListParams, AVAILABILITY_OPTIONS } from '../types'

export default function BooksPage() {
  const [books, setBooks] = useState<BookResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingBook, setEditingBook] = useState<BookResponse | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [filters, setFilters] = useState<BookListParams>({})
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })

  const [form, setForm] = useState<BookRequest>({
    isbn: '',
    title: '',
    author: '',
    publisher: '',
    publication_date: '',
    genre: '',
    description: '',
    cover_image_url: '',
    pages: undefined,
    language: 'English',
  })

  useEffect(() => {
    loadBooks(filters)
  }, [filters])

  const loadBooks = async (params: BookListParams) => {
    try {
      setLoading(true)
      const response = await get_books(params)
      setBooks(response.books)
      setPagination({
        page: response.page,
        page_size: response.page_size,
        total: response.total,
        total_pages: response.total_pages,
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSubmitting(true)
      if (editingBook) {
        const updated = await update_book(editingBook.id, form)
        setBooks(books.map(book => book.id === editingBook.id ? updated : book))
        setToast('Book updated successfully')
      } else {
        const created = await create_book(form)
        setBooks([...books, created])
        setToast('Book created successfully')
      }
      setShowModal(false)
      setEditingBook(null)
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (book: BookResponse) => {
    setEditingBook(book)
    setForm({
      isbn: book.isbn,
      title: book.title,
      author: book.author,
      publisher: book.publisher,
      publication_date: book.publication_date,
      genre: book.genre,
      description: book.description || '',
      cover_image_url: book.cover_image_url || '',
      pages: book.pages,
      language: book.language,
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this book?')) return
    try {
      await delete_book(id)
      setBooks(books.filter(book => book.id !== id))
      setToast('Book deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      isbn: '',
      title: '',
      author: '',
      publisher: '',
      publication_date: '',
      genre: '',
      description: '',
      cover_image_url: '',
      pages: undefined,
      language: 'English',
    })
  }

  const columns: Column<BookResponse>[] = [
    {
      key: 'cover_image_url',
      header: 'Cover',
      render: (value, row) => (
        value ? 
          <img src={String(value)} alt={row.title} className="cover-image" /> :
          <div className="cover-placeholder">No Image</div>
      ),
    },
    { key: 'title', header: 'Title' },
    { key: 'author', header: 'Author' },
    { key: 'genre', header: 'Genre' },
    { key: 'publication_date', header: 'Publication Date' },
    { 
      key: 'available_copies', 
      header: 'Available Copies',
      render: (value, row) => `${value}/${row.total_copies}`,
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button onClick={() => handleEdit(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
          <button onClick={() => handleDelete(row.id)} className="btn btn-sm btn-danger">
            Delete
          </button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Books</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          + Add Book
        </button>
      </div>

      <div className="filters">
        <input
          type="text"
          placeholder="Search books..."
          className="filter-input"
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <input
          type="text"
          placeholder="Genre"
          className="filter-input"
          value={filters.genre || ''}
          onChange={(e) => setFilters({ ...filters, genre: e.target.value, page: 1 })}
        />
        <input
          type="text"
          placeholder="Author"
          className="filter-input"
          value={filters.author || ''}
          onChange={(e) => setFilters({ ...filters, author: e.target.value, page: 1 })}
        />
        <select
          className="filter-select"
          value={filters.availability || 'all'}
          onChange={(e) => setFilters({ ...filters, availability: e.target.value as typeof AVAILABILITY_OPTIONS[number], page: 1 })}
        >
          <option value="all">All Books</option>
          <option value="available">Available</option>
          <option value="unavailable">Unavailable</option>
        </select>
        <input
          type="number"
          placeholder="Publication Year"
          className="filter-input"
          value={filters.publication_year || ''}
          onChange={(e) => setFilters({ ...filters, publication_year: e.target.value ? Number(e.target.value) : undefined, page: 1 })}
        />
      </div>

      {loading && <div className="loading">Loading books...</div>}
      {error && <div className="toast error">{error}</div>}
      
      <DataTable data={books} columns={columns} />

      <div className="pagination">
        <button 
          onClick={() => setFilters({ ...filters, page: Math.max(1, pagination.page - 1) })}
          disabled={pagination.page <= 1}
          className="btn btn-secondary"
        >
          Previous
        </button>
        <span className="pagination-info">
          Page {pagination.page} of {pagination.total_pages} ({pagination.total} total)
        </span>
        <button 
          onClick={() => setFilters({ ...filters, page: Math.min(pagination.total_pages, pagination.page + 1) })}
          disabled={pagination.page >= pagination.total_pages}
          className="btn btn-secondary"
        >
          Next
        </button>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingBook ? 'Edit Book' : 'Add New Book'}</h2>
              <button onClick={() => setShowModal(false)} className="close-btn">&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">ISBN *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={form.isbn}
                  onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Author *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Publisher *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={form.publisher}
                  onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Publication Date *</label>
                <input
                  type="date"
                  required
                  className="form-input"
                  value={form.publication_date}
                  onChange={(e) => setForm({ ...form, publication_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Genre *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={form.genre}
                  onChange={(e) => setForm({ ...form, genre: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Cover Image URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={form.cover_image_url}
                  onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Pages</label>
                <input
                  type="number"
                  min="1"
                  className="form-input"
                  value={form.pages || ''}
                  onChange={(e) => setForm({ ...form, pages: e.target.value ? Number(e.target.value) : undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Language</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.language}
                  onChange={(e) => setForm({ ...form, language: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Saving...' : editingBook ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  )
}