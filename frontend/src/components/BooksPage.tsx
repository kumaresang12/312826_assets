import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Search, BookOpen } from 'lucide-react';
import * as api from '../api-client';
import type { Book, BookCreate, BookUpdate } from '../types';

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availableFilter, setAvailableFilter] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [formData, setFormData] = useState<BookCreate>({
    isbn: '',
    title: '',
    author: '',
    publisher: '',
    publication_year: undefined,
    category: '',
    description: '',
    total_copies: 1,
    shelf_location: '',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchBooks = async () => {
    try {
      setLoading(true);
      const data = searchQuery
        ? await api.searchBooks(searchQuery, categoryFilter || undefined, availableFilter)
        : await api.getBooks(categoryFilter || undefined, availableFilter);
      setBooks(data);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load books');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await api.getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, [categoryFilter, availableFilter]);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery !== '') {
        fetchBooks();
      }
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const handleOpenModal = (book?: Book) => {
    if (book) {
      setEditingBook(book);
      setFormData({
        isbn: book.isbn,
        title: book.title,
        author: book.author,
        publisher: book.publisher || '',
        publication_year: book.publication_year || undefined,
        category: book.category || '',
        description: book.description || '',
        total_copies: book.total_copies,
        shelf_location: book.shelf_location || '',
      });
    } else {
      setEditingBook(null);
      setFormData({
        isbn: '',
        title: '',
        author: '',
        publisher: '',
        publication_year: undefined,
        category: '',
        description: '',
        total_copies: 1,
        shelf_location: '',
      });
    }
    setFormError('');
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingBook(null);
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    try {
      if (editingBook) {
        const updateData: BookUpdate = {
          title: formData.title,
          author: formData.author,
          publisher: formData.publisher || undefined,
          publication_year: formData.publication_year,
          category: formData.category || undefined,
          description: formData.description || undefined,
          total_copies: formData.total_copies,
          shelf_location: formData.shelf_location || undefined,
        };
        await api.updateBook(editingBook.id, updateData);
      } else {
        await api.createBook(formData);
      }
      handleCloseModal();
      fetchBooks();
      fetchCategories();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save book');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (bookId: string) => {
    if (!confirm('Are you sure you want to remove this book from the catalog?')) return;
    
    try {
      await api.deleteBook(bookId);
      fetchBooks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete book');
    }
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Book Catalog</h1>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => handleOpenModal()}>
            <Plus size={16} />
            Add Book
          </button>
        </div>
      </div>

      <div className="page-content">
        {error && <div className="alert alert-danger">{error}</div>}

        {/* Search & Filters */}
        <div className="search-bar">
          <div className="search-input-wrapper">
            <Search />
            <input
              type="text"
              className="search-input"
              placeholder="Search by title, author, ISBN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select
            className="form-select filter-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={availableFilter}
              onChange={(e) => setAvailableFilter(e.target.checked)}
            />
            <span className="text-sm">Available only</span>
          </label>
        </div>

        {/* Books Table */}
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Author</th>
                  <th>ISBN</th>
                  <th>Category</th>
                  <th>Available</th>
                  <th>Location</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7}>
                      <div className="loading">
                        <div className="spinner"></div>
                      </div>
                    </td>
                  </tr>
                ) : books.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-gray-500">
                      No books found
                    </td>
                  </tr>
                ) : (
                  books.map((book) => (
                    <tr key={book.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div
                            className="metric-icon blue"
                            style={{ width: '36px', height: '36px' }}
                          >
                            <BookOpen size={18} />
                          </div>
                          <div>
                            <div className="font-medium">{book.title}</div>
                            {book.publication_year && (
                              <div className="text-xs text-gray-500">
                                {book.publication_year}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>{book.author}</td>
                      <td className="text-sm">{book.isbn}</td>
                      <td>
                        {book.category && (
                          <span className="badge badge-info">{book.category}</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            book.available_copies > 0 ? 'badge-success' : 'badge-danger'
                          }`}
                        >
                          {book.available_copies} / {book.total_copies}
                        </span>
                      </td>
                      <td className="text-sm">{book.shelf_location || '-'}</td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleOpenModal(book)}
                            title="Edit"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDelete(book.id)}
                            title="Remove"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add/Edit Book Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingBook ? 'Edit Book' : 'Add New Book'}
              </h3>
              <button className="modal-close" onClick={handleCloseModal}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && <div className="alert alert-danger">{formError}</div>}

                <div className="form-group">
                  <label className="form-label">ISBN *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.isbn}
                    onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                    required
                    disabled={!!editingBook}
                    placeholder="10 or 13 digits"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Author *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.author}
                      onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Publisher</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.publisher}
                      onChange={(e) => setFormData({ ...formData, publisher: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Publication Year</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formData.publication_year || ''}
                      onChange={(e) => setFormData({ ...formData, publication_year: e.target.value ? parseInt(e.target.value) : undefined })}
                      min="1000"
                      max={new Date().getFullYear()}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      list="categories"
                    />
                    <datalist id="categories">
                      {categories.map((cat) => (
                        <option key={cat} value={cat} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Total Copies *</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formData.total_copies}
                      onChange={(e) => setFormData({ ...formData, total_copies: parseInt(e.target.value) || 1 })}
                      min="1"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Shelf Location</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.shelf_location}
                      onChange={(e) => setFormData({ ...formData, shelf_location: e.target.value })}
                      placeholder="e.g., A-101"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingBook ? 'Update Book' : 'Add Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
