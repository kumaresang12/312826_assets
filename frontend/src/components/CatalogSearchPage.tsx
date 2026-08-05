import { useState, useEffect } from 'react';
import { Search, BookOpen, Filter, Calendar, User as UserIcon } from 'lucide-react';
import * as api from '../api-client';
import type { Book } from '../types';

export default function CatalogSearchPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const fetchBooks = async () => {
    try {
      setLoading(true);
      const data = searchQuery
        ? await api.searchBooks(searchQuery, categoryFilter || undefined, availableOnly)
        : await api.getBooks(categoryFilter || undefined, availableOnly);
      setBooks(data);
    } catch (err) {
      console.error('Failed to fetch books:', err);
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
    fetchCategories();
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchBooks();
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, categoryFilter, availableOnly]);

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Book Catalog</h1>
        <div className="page-actions">
          <div className="btn-group">
            <button
              className={`btn ${viewMode === 'grid' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('grid')}
            >
              Grid
            </button>
            <button
              className={`btn ${viewMode === 'list' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('list')}
            >
              List
            </button>
          </div>
        </div>
      </div>

      <div className="page-content">
        {/* Search & Filters */}
        <div className="card mb-4">
          <div className="card-body">
            <div className="search-filters">
              <div className="search-input-wrapper" style={{ flex: 1 }}>
                <Search />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search by title, author, ISBN, or keyword..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="filter-group">
                <Filter size={16} />
                <select
                  className="form-select"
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
              </div>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => setAvailableOnly(e.target.checked)}
                />
                <span>Available only</span>
              </label>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
          </div>
        ) : viewMode === 'grid' ? (
          /* Grid View */
          <div className="book-grid">
            {books.map((book) => (
              <div key={book.id} className="book-card">
                <div className="book-cover">
                  <BookOpen size={48} />
                </div>
                <div className="book-info">
                  <h3 className="book-title">{book.title}</h3>
                  <p className="book-author">
                    <UserIcon size={14} />
                    {book.author}
                  </p>
                  {book.category && (
                    <span className="badge badge-info">{book.category}</span>
                  )}
                  <div className="book-meta">
                    {book.publication_year && (
                      <span className="meta-item">
                        <Calendar size={12} />
                        {book.publication_year}
                      </span>
                    )}
                  </div>
                  <div className="book-availability">
                    <span
                      className={`badge ${
                        book.available_copies > 0 ? 'badge-success' : 'badge-danger'
                      }`}
                    >
                      {book.available_copies > 0
                        ? `${book.available_copies} available`
                        : 'Not available'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {books.length === 0 && (
              <div className="empty-state">
                <BookOpen size={48} />
                <h3>No books found</h3>
                <p>Try adjusting your search or filters</p>
              </div>
            )}
          </div>
        ) : (
          /* List View */
          <div className="card">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Author</th>
                    <th>ISBN</th>
                    <th>Category</th>
                    <th>Year</th>
                    <th>Availability</th>
                    <th>Location</th>
                  </tr>
                </thead>
                <tbody>
                  {books.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center text-gray-500">
                        No books found
                      </td>
                    </tr>
                  ) : (
                    books.map((book) => (
                      <tr key={book.id}>
                        <td className="font-medium">{book.title}</td>
                        <td>{book.author}</td>
                        <td className="text-sm">{book.isbn}</td>
                        <td>
                          {book.category && (
                            <span className="badge badge-info">{book.category}</span>
                          )}
                        </td>
                        <td className="text-sm">{book.publication_year || '-'}</td>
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
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
