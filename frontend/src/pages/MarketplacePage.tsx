import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_marketplace_items, add_favorite, remove_favorite } from '../api-client';
import type { MarketplaceItemResponse, MarketplaceListParams } from '../types';
import { MARKETPLACE_CATEGORY_OPTIONS } from '../types';

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<MarketplaceItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MarketplaceListParams>({ page: 1, page_size: 20 });
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_marketplace_items(filters);
        setItems(data.items);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setFilters(prev => ({ ...prev, search: value, page: 1 }));
  };

  const handleFavorite = async (item: MarketplaceItemResponse) => {
    try {
      if (item.is_favorited) {
        await remove_favorite(item.id);
      } else {
        await add_favorite({ item_type: 'marketplace_item', item_id: item.id });
      }
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, is_favorited: !i.is_favorited } : i));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="main-container">
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <p className="page-subtitle">Browse solutions, templates, and assets</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src="/icons/svg.svg" alt="Search" className="search-icon" />
          <input type="text" className="search-input" placeholder="Search marketplace..." value={search} onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <select style={{ height: 44, padding: '0 16px', border: '1px solid var(--color-text-secondary)', borderRadius: 8 }} onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value || undefined, page: 1 }))}>
          <option value="">All Categories</option>
          {MARKETPLACE_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">No items found</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {items.map(item => (
            <div key={item.id} style={{ background: 'white', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 16, cursor: 'pointer' }} onClick={() => navigate(`/marketplace/${item.id}`)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontWeight: 500 }}>{item.name}</span>
                <button onClick={(e) => { e.stopPropagation(); handleFavorite(item); }} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                  {item.is_favorited ? '★' : '☆'}
                </button>
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-primary)', marginBottom: 8 }}>{item.category}</div>
              <div style={{ fontSize: 13, color: 'var(--color-primary)' }}>{item.description}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}