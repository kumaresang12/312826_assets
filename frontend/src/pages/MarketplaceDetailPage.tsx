import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_marketplace_item, check_favorite, add_favorite, remove_favorite } from '../api-client';
import type { MarketplaceItemResponse } from '../types';

export default function MarketplaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<MarketplaceItemResponse | null>(null);
  const [favoriteId, setFavoriteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [itemData, favData] = await Promise.all([
          get_marketplace_item(id),
          check_favorite('marketplace_item', id),
        ]);
        setItem(itemData);
        setFavoriteId(favData.favorite_id);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleFavoriteToggle = async () => {
    if (!id) return;
    try {
      if (favoriteId) {
        await remove_favorite(favoriteId);
        setFavoriteId(null);
      } else {
        const fav = await add_favorite({ item_type: 'marketplace_item', item_id: id });
        setFavoriteId(fav.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="error-message">Item not found</div>;

  return (
    <div className="main-container">
      <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', marginBottom: 16, color: 'var(--color-teal)' }}>← Back</button>
      <div style={{ background: 'white', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 16 }}>
          <h1 className="page-title">{item.name}</h1>
          <button onClick={handleFavoriteToggle} style={{ background: 'none', border: '1px solid var(--color-text-secondary)', borderRadius: 8, padding: '8px 16px', cursor: 'pointer' }}>
            {favoriteId ? '★ Favorited' : '☆ Add to Favorites'}
          </button>
        </div>
        <div style={{ marginBottom: 16 }}><strong>Category:</strong> {item.category}</div>
        <div style={{ marginBottom: 16 }}><strong>Description:</strong> {item.description || 'No description'}</div>
        <div style={{ marginBottom: 16 }}><strong>Tags:</strong> {item.tags.join(', ') || 'None'}</div>
        <div><strong>Popularity:</strong> {item.popularity}</div>
      </div>
    </div>
  );
}