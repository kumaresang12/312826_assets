import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_products, list_categories } from '../api-client';
import type { ProductListResponse, CategoryResponse, ProductListParams } from '../types';
import { BASE } from '../api-client';
function StarRating({ rating }: { rating: number | null }) {
  if (rating === null) return <span className="stars">☆☆☆☆☆</span>;
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);
  return (
    <span className="stars">
      {'★'.repeat(full)}
      {half ? '⯨' : ''}
      {'☆'.repeat(empty)}
    </span>
  );
}
export default function ProductsPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductListResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ProductListParams>({
    page: 1,
    page_size: 12,
    sort_by: 'created_at',
    order: 'desc'
  });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    categories: true,
    price: true,
    rating: false,
    availability: false
  });
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await list_categories();
        setCategories(data.items);
      } catch (e) {
        console.error('Failed to load categories:', e);
      }
    };
    loadCategories();
  }, []);
  const loadProducts = useCallback(async (params: ProductListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_products(params);
      setProducts(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadProducts(filters);
  }, [filters, loadProducts]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof ProductListParams, value: string | number | boolean | undefined) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };
  const clearFilters = () => {
    setSearchInput('');
    setFilters({ page: 1, page_size: 12, sort_by: 'created_at', order: 'desc' });
  };
  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };
  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };
  const renderPagination = () => {
    const pages = [];
    const current = filters.page || 1;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= current - 2 && i <= current + 2)) {
        pages.push(
          <button
            key={i}
            className={`btn btn-sm ${i === current ? 'btn-primary active' : 'btn-secondary'}`}
            onClick={() => handlePageChange(i)}
          >
            {i}
          </button>
        );
      } else if (i === current - 3 || i === current + 3) {
        pages.push(<span key={i}>...</span>);
      }
    }
    return (
      <div className="pagination">
        <button
          className="btn btn-sm btn-secondary"
          disabled={current === 1}
          onClick={() => handlePageChange(current - 1)}
        >
          ← Prev
        </button>
        {pages}
        <button
          className="btn btn-sm btn-secondary"
          disabled={current === totalPages}
          onClick={() => handlePageChange(current + 1)}
        >
          Next →
        </button>
      </div>
    );
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Products</h1>
      </div>
      <div className="products-layout">
        <aside className="filters-sidebar">
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3>Filters</h3>
              <button className="clear-filters" onClick={clearFilters}>Clear all</button>
            </div>
            <div className="form-group">
              <input
                type="text"
                className="input"
                placeholder="Search products..."
                value={searchInput}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
            <div className="filter-section">
              <div
                className={`filter-header ${!openSections.categories ? 'collapsed' : ''}`}
                onClick={() => toggleSection('categories')}
              >
                <span>Categories</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M19 9l-7 7-7-7"/>
                </svg>
              </div>
              <div className={`filter-content ${!openSections.categories ? 'hidden' : ''}`}>
                <select
                  className="select"
                  value={filters.category_id || ''}
                  onChange={(e) => handleFilterChange('category_id', e.target.value || undefined)}
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="filter-section">
              <div
                className={`filter-header ${!openSections.price ? 'collapsed' : ''}`}
                onClick={() => toggleSection('price')}
              >
                <span>Price Range</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M19 9l-7 7-7-7"/>
                </svg>
              </div>
              <div className={`filter-content ${!openSections.price ? 'hidden' : ''}`}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="number"
                    className="input"
                    placeholder="Min"
                    min="0"
                    value={filters.min_price ?? ''}
                    onBlur={(e) => handleFilterChange('min_price', e.target.value ? Number(e.target.value) : undefined)}
                    onChange={(e) => setFilters((prev) => ({ ...prev, min_price: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                  <input
                    type="number"
                    className="input"
                    placeholder="Max"
                    min="0"
                    value={filters.max_price ?? ''}
                    onBlur={(e) => handleFilterChange('max_price', e.target.value ? Number(e.target.value) : undefined)}
                    onChange={(e) => setFilters((prev) => ({ ...prev, max_price: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
              </div>
            </div>
            <div className="filter-section">
              <div
                className={`filter-header ${!openSections.rating ? 'collapsed' : ''}`}
                onClick={() => toggleSection('rating')}
              >
                <span>Rating</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M19 9l-7 7-7-7"/>
                </svg>
              </div>
              <div className={`filter-content ${!openSections.rating ? 'hidden' : ''}`}>
                <select
                  className="select"
                  value={filters.min_rating ?? ''}
                  onChange={(e) => handleFilterChange('min_rating', e.target.value ? Number(e.target.value) : undefined)}
                >
                  <option value="">Any Rating</option>
                  <option value="4">4+ Stars</option>
                  <option value="3">3+ Stars</option>
                  <option value="2">2+ Stars</option>
                  <option value="1">1+ Stars</option>
                </select>
              </div>
            </div>
            <div className="filter-section">
              <div
                className={`filter-header ${!openSections.availability ? 'collapsed' : ''}`}
                onClick={() => toggleSection('availability')}
              >
                <span>Availability</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M19 9l-7 7-7-7"/>
                </svg>
              </div>
              <div className={`filter-content ${!openSections.availability ? 'hidden' : ''}`}>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={filters.in_stock === true}
                    onChange={(e) => handleFilterChange('in_stock', e.target.checked ? true : undefined)}
                  />
                  In Stock Only
                </label>
              </div>
            </div>
          </div>
        </aside>
        <div className="products-main">
          <div className="sort-controls">
            <select
              className="select"
              style={{ width: 'auto' }}
              value={filters.sort_by || 'created_at'}
              onChange={(e) => handleFilterChange('sort_by', e.target.value as ProductListParams['sort_by'])}
            >
              <option value="created_at">Newest</option>
              <option value="name">Name</option>
              <option value="price">Price</option>
              <option value="average_rating">Rating</option>
            </select>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => handleFilterChange('order', filters.order === 'asc' ? 'desc' : 'asc')}
            >
              {filters.order === 'asc' ? '↑ Ascending' : '↓ Descending'}
            </button>
          </div>
          <p className="results-count">{total} product{total !== 1 ? 's' : ''} found</p>
          {error && <div className="card" style={{ color: 'var(--accent)', marginBottom: '20px' }}>Error: {error}</div>}
          {loading ? (
            <div className="grid grid-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="skeleton skeleton-card" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
              </svg>
              <h3>No products found</h3>
              <p>Try adjusting your filters or search term</p>
            </div>
          ) : (
            <div className="grid grid-4">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="product-card"
                  onClick={() => navigate(`/products/${product.id}`)}
                >
                  {product.primary_image_url ? (
                    <img
                      src={product.primary_image_url}
                      alt={product.name}
                      className="product-image"
                      onError={(e) => { (e.target as HTMLImageElement).src = `${BASE}/placeholder.svg`; }}
                    />
                  ) : (
                    <div className="product-image" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                      No Image
                    </div>
                  )}
                  <div className="product-info">
                    <h3 className="product-name">{product.name}</h3>
                    <div className="product-price">
                      {product.sale_price ? (
                        <>
                          <span className="price-current price-sale">${product.sale_price.toFixed(2)}</span>
                          <span className="price-original">${product.price.toFixed(2)}</span>
                        </>
                      ) : (
                        <span className="price-current">${product.price.toFixed(2)}</span>
                      )}
                    </div>
                    <div className="product-meta">
                      <div className="rating">
                        <StarRating rating={product.average_rating} />
                        <span>({product.review_count})</span>
                      </div>
                      <span className={`stock-badge ${product.is_in_stock ? 'stock-in' : 'stock-out'}`}>
                        {product.is_in_stock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {!loading && totalPages > 1 && renderPagination()}
        </div>
      </div>
    </div>
  );
}