import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_products, get_categories } from '../api-client';
import type { ProductResponse, CategoryResponse, Category } from '../types';
import { CATEGORY_OPTIONS } from '../types';
import { BASE } from '../api-client';

export default function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [categoryFilter, setCategoryFilter] = useState<Category | ''>('');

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
    const query = searchParams.get('q') || '';
    setSearchInput(query);
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_products({
          search: query || undefined,
          category: categoryFilter || undefined,
          page_size: 20
        });
        setProducts(res.items);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [searchParams, categoryFilter]);

  const handleSearchKeyUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setSearchParams({ q: searchInput });
    }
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

  const query = searchParams.get('q') || '';

  return (
    <div>
      <div className="page-header">
        <h1>Search Results</h1>
        {query && <p>Showing results for "{query}"</p>}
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
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value as Category | '')}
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
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <h3>No products found</h3>
          <p>Try a different search term or filter</p>
        </div>
      ) : (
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
      )}
    </div>
  );
}