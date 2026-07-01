import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_products, get_categories } from '../api-client';
import type { ProductResponse, CategoryResponse, ProductListParams, Category } from '../types';
import { CATEGORY_OPTIONS } from '../types';
import { BASE } from '../api-client';

export default function ProductsPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProductListParams>({ page: 1, page_size: 12 });
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await get_categories();
        setCategories(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_products(filters);
        setProducts(res.items);
        setTotalPages(res.total_pages);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);

  const handleSearchKeyUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setFilters({ ...filters, search: searchInput || undefined, page: 1 });
    }
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setFilters({ ...filters, category: val ? val as Category : undefined, page: 1 });
  };

  const handlePriceBlur = (field: 'min_price' | 'max_price', value: string) => {
    const num = value ? Number(value) : undefined;
    setFilters({ ...filters, [field]: num, page: 1 });
  };

  const handleInStockChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters({ ...filters, in_stock: e.target.checked || undefined, page: 1 });
  };

  const handlePageChange = (page: number) => {
    setFilters({ ...filters, page });
  };

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i} style={{ color: i <= rating ? '#f59e0b' : '#e2e8f0' }}>★</span>
      );
    }
    return stars;
  };

  return (
    <div>
      <div className="page-header">
        <h1>Products</h1>
        <p>Browse our collection</p>
      </div>
      <div className="filters">
        <div className="form-group">
          <label>Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search products..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            onKeyUp={handleSearchKeyUp}
          />
        </div>
        <div className="form-group">
          <label>Category</label>
          <select
            className="select"
            value={filters.category || ''}
            onChange={handleCategoryChange}
          >
            <option value="">All Categories</option>
            {categories.length > 0
              ? categories.map(cat => (
                  <option key={cat.id} value={cat.slug}>{cat.name}</option>
                ))
              : CATEGORY_OPTIONS.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))
            }
          </select>
        </div>
        <div className="form-group">
          <label>Min Price</label>
          <input
            type="number"
            className="input"
            placeholder="0"
            min="0"
            onBlur={e => handlePriceBlur('min_price', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Max Price</label>
          <input
            type="number"
            className="input"
            placeholder="Any"
            min="0"
            onBlur={e => handlePriceBlur('max_price', e.target.value)}
          />
        </div>
        <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
          <input
            type="checkbox"
            id="in-stock"
            checked={filters.in_stock || false}
            onChange={handleInStockChange}
          />
          <label htmlFor="in-stock" style={{ marginBottom: 0 }}>In Stock Only</label>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <h3>No products found</h3>
          <p>Try adjusting your filters</p>
        </div>
      ) : (
        <>
          <div className="grid grid-4">
            {products.map(product => (
              <div
                key={product.id}
                className="product-card"
                onClick={() => navigate(`/product/${product.id}`)}
              >
                <div style={{ position: 'relative' }}>
                  <img
                    className="product-card-image"
                    src={product.image_url || `${BASE}/placeholder-product.jpg`}
                    alt={product.name}
                  />
                  {product.is_featured && <span className="featured-badge">⭐ Featured</span>}
                  <span className={`badge stock-badge ${product.stock_quantity > 0 ? 'badge-green' : 'badge-red'}`}>
                    {product.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>
                <div className="product-card-body">
                  <div className="product-card-category">{product.category}</div>
                  <div className="product-card-title">{product.name}</div>
                  <div className="product-card-price">
                    ${product.price.toFixed(2)}
                    {product.original_price && (
                      <span className="original">${product.original_price.toFixed(2)}</span>
                    )}
                  </div>
                  <div className="product-card-rating">
                    {renderStars(product.rating)}
                    <span style={{ color: '#64748b', marginLeft: '4px' }}>({product.review_count})</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="pagination">
            <button
              disabled={filters.page === 1}
              onClick={() => handlePageChange((filters.page || 1) - 1)}
            >
              Previous
            </button>
            <span>Page {filters.page} of {totalPages}</span>
            <button
              disabled={filters.page === totalPages}
              onClick={() => handlePageChange((filters.page || 1) + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}