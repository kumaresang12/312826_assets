import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_marketplace_items, get_marketplace_categories, toggle_marketplace_favorite } from '../api-client';
import type { MarketplaceItem, MarketplaceListParams } from '../types';
const MarketplacePage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadItems = async (params: MarketplaceListParams) => {
    setLoading(true);
    try {
      const res = await get_marketplace_items(params);
      setItems(res.items);
      setTotalPages(res.total_pages);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    get_marketplace_categories().then(res => setCategories(res.categories));
  }, []);
  useEffect(() => {
    loadItems({ search, category: category || undefined, page, page_size: 12 });
  }, [search, category, page]);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setSearch(v); setPage(1); }, 300);
    setDebounce(t);
  };
  const handleFavorite = async (item: MarketplaceItem) => {
    const updated = await toggle_marketplace_favorite(item.id, { is_favorite: !item.is_favorite });
    setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <p className="page-subtitle">Browse available solutions and tools</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <input type="text" className="search-input" placeholder="Search..." onChange={handleSearchChange} style={{ paddingLeft: '16px' }} />
        </div>
        <select className="page-size-dropdown" style={{ width: '150px' }} value={category} onChange={e => { setCategory(e.target.value); setPage(1); }}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {loading ? <div className="loading-screen">Loading...</div> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
          {items.map(item => (
            <div key={item.id} style={{ background: 'white', borderRadius: '12px', border: '1px solid var(--color-text-secondary)', padding: '20px', cursor: 'pointer' }} onClick={() => navigate(`/marketplace/${item.id}`)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ fontWeight: 500 }}>{item.name}</span>
                <button onClick={e => { e.stopPropagation(); handleFavorite(item); }} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill={item.is_favorite ? '#59C0B7' : 'none'} stroke="#59C0B7" strokeWidth="2">
                    <path d="M10 3L12 7L16 8L13 11L14 16L10 14L6 16L7 11L4 8L8 7L10 3Z" />
                  </svg>
                </button>
              </div>
              <div style={{ color: 'var(--color-primary)', fontSize: '13px', marginBottom: '8px' }}>{item.category}</div>
              <div style={{ color: 'var(--color-primary)', fontSize: '13px' }}>{item.description?.slice(0, 100)}</div>
            </div>
          ))}
        </div>
      )}
      {totalPages > 1 && (
        <div className="pagination-controls" style={{ marginTop: '20px', justifyContent: 'center' }}>
          <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
          <span style={{ padding: '0 12px' }}>Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
};
export default MarketplacePage;