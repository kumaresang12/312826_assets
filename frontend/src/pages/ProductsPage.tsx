import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_products, list_categories, add_cart_item } from '../api-client';
import type { ProductResponse, CategoryResponse, ProductListParams, SortBy, Order } from '../types';
import { SORT_BY_OPTIONS, ORDER_OPTIONS } from '../types';
import { BASE } from '../api-client';

export default function ProductsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [addingToCart, setAddingToCart] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProductListParams>({
    search: searchParams.get('search') || '',
    category_id: searchParams.get('category_id') || '',
    min_price: searchParams.get('min_price') ? Number(searchParams.get('min_price')) : undefined,
    max_price: searchParams.get('max_price') ? Number(searchParams.get('max_price')) : undefined,
    in_stock: searchParams.get('in_stock') === 'true' || undefined,
    sort_by: (searchParams.get('sort_by') as SortBy) || undefined,
    order: (searchParams.get('order') as Order) || undefined,
    page: 1,
    page_size: 12
  });

  const loadData = async (params: ProductListParams) => {
    setLoading(true);
    try {
      const res = await list_products(params);
      setProducts(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const cats = await list_categories();
        setCategories(cats);
      } catch { /* ignore */ }
    };
    loadCategories();
  }, []);

  useEffect(() => { loadData(filters); }, [filters]);

  const updateFilter = (key: keyof ProductListParams, value: string | number | boolean | undefined) => {
    const newFilters = { ...filters, [key]: value, page: 1 };
    setFilters(newFilters);
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) params.set(k, String(v));
    });
    setSearchParams(params);
  };

  const handleAddToCart = async (product: ProductResponse) => {
    if (product.stock_quantity === 0) return;
    setAddingToCart(product.id);
    try {
      await add_cart_item({ product_id: product.id, quantity: 1 });
      setToast(`${product.name} added to cart`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setAddingToCart(null);
    }
  };

  const getStockStatus = (qty: number) => {
    if (qty === 0) return { text: 'Out of Stock', cls: 'stock-out' };
    if (qty <= 10) return { text: `Low Stock (${qty})`, cls: 'stock-low' };
    return { text: 'In Stock', cls: 'stock-in' };
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input type="text" className="filter-input" placeholder="Search products..."
              value={filters.search || ''} onChange={(e) => updateFilter('search', e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Category</label>
            <select className="filter-input" value={filters.category_id || ''}
              onChange={(e) => updateFilter('category_id', e.target.value)}>
              <option value="">All Categories</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Min Price</label>
            <input type="number" className="filter-input" placeholder="0" min={0}
              value={filters.min_price || ''} onChange={(e) => updateFilter('min_price', e.target.value ? Number(e.target.value) : undefined)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Max Price</label>
            <input type="number" className="filter-input" placeholder="Any" min={0}
              value={filters.max_price || ''} onChange={(e) => updateFilter('max_price', e.target.value ? Number(e.target.value) : undefined)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">In Stock Only</label>
            <input type="checkbox" checked={filters.in_stock || false}
              onChange={(e) => updateFilter('in_stock', e.target.checked || undefined)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Sort By</label>
            <select className="filter-input" value={filters.sort_by || ''}
              onChange={(e) => updateFilter('sort_by', e.target.value as SortBy || undefined)}>
              <option value="">Default</option>
              {SORT_BY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Order</label>
            <select className="filter-input" value={filters.order || ''}
              onChange={(e) => updateFilter('order', e.target.value as Order || undefined)}>
              {ORDER_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        </div>
        <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>{total} products found</div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : products.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">🛍️</div>
          <div className="empty-state-title">No products found</div>
          <p>Try adjusting your filters</p>
        </div>
      ) : (
        <>
          <div className="product-grid">
            {products.map(p => {
              const stock = getStockStatus(p.stock_quantity);
              return (
                <div key={p.id} className="product-card" onClick={() => navigate(`/products/${p.id}`)}>
                  <img src={p.images[0] || `${BASE}/placeholder.jpg`} alt={p.name} className="product-card-image" />
                  <div className="product-card-body">
                    <div className="product-card-name">{p.name}</div>
                    <div className="product-card-category">{p.category_name}</div>
                    <div className="product-card-price">
                      <span className="product-card-price-current">${p.price.toFixed(2)}</span>
                      {p.compare_at_price && <span className="product-card-price-compare">${p.compare_at_price.toFixed(2)}</span>}
                    </div>
                    <div className="product-card-rating">⭐ {p.rating.toFixed(1)} ({p.review_count})</div>
                    <div className={`product-card-stock ${stock.cls}`}>{stock.text}</div>
                    <button className="btn btn-primary btn-sm" style={{ marginTop: '0.75rem', width: '100%' }}
                      onClick={(e) => { e.stopPropagation(); handleAddToCart(p); }}
                      disabled={p.stock_quantity === 0 || addingToCart === p.id}>
                      {addingToCart === p.id ? 'Adding...' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1}
                onClick={() => setFilters({ ...filters, page: page - 1 })}>Prev</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = i + 1;
                return (
                  <button key={p} className={`pagination-btn ${page === p ? 'active' : ''}`}
                    onClick={() => setFilters({ ...filters, page: p })}>{p}</button>
                );
              })}
              {totalPages > 5 && <span>...</span>}
              <button className="pagination-btn" disabled={page === totalPages}
                onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
            </div>
          )}
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}