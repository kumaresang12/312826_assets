import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_favorites, toggle_project_favorite, toggle_marketplace_favorite } from '../api-client';
import type { FavoriteItem, FavoritesListParams, FavoriteItemType } from '../types';
const FavoritesPage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FavoriteItemType | ''>('');
  const loadFavorites = async (params: FavoritesListParams) => {
    setLoading(true);
    const res = await get_favorites(params);
    setItems(res.items);
    setLoading(false);
  };
  useEffect(() => {
    loadFavorites({ item_type: filter || undefined });
  }, [filter]);
  const handleUnfavorite = async (item: FavoriteItem) => {
    if (item.item_type === 'project') {
      await toggle_project_favorite(item.item_id, { is_favorite: false });
    } else {
      await toggle_marketplace_favorite(item.item_id, { is_favorite: false });
    }
    setItems(prev => prev.filter(i => i.id !== item.id));
  };
  const handleClick = (item: FavoriteItem) => {
    if (item.item_type === 'project') navigate(`/projects/${item.item_id}`);
    else navigate(`/marketplace/${item.item_id}`);
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Favorites</h1>
        <p className="page-subtitle">Your favorite projects and marketplace items</p>
      </div>
      <div className="toolbar">
        <select className="page-size-dropdown" style={{ width: '180px' }} value={filter} onChange={e => setFilter(e.target.value as FavoriteItemType | '')}>
          <option value="">All Types</option>
          <option value="project">Projects</option>
          <option value="marketplace_item">Marketplace Items</option>
        </select>
      </div>
      {loading ? <div className="loading-screen">Loading...</div> : items.length === 0 ? (
        <div className="empty-state">No favorites yet</div>
      ) : (
        <div className="table-container">
          {items.map(item => (
            <div key={item.id} className="table-row" style={{ gridTemplateColumns: '1fr 120px 1fr 60px', cursor: 'pointer' }} onClick={() => handleClick(item)}>
              <div className="cell-client">{item.item_name}</div>
              <div className="cell-text">{item.item_type === 'project' ? 'Project' : 'Marketplace'}</div>
              <div className="cell-text">{item.item_description}</div>
              <div><button onClick={e => { e.stopPropagation(); handleUnfavorite(item); }} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="#59C0B7" stroke="#59C0B7" strokeWidth="2"><path d="M10 3L12 7L16 8L13 11L14 16L10 14L6 16L7 11L4 8L8 7L10 3Z" /></svg>
              </button></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default FavoritesPage;