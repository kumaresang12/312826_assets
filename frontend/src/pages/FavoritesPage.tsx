import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_favorites, remove_favorite } from '../api-client';
import type { FavoriteResponse, FavoriteListParams } from '../types';
import { FAVORITE_ITEM_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FavoriteListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_favorites(filters);
        setFavorites(data.items);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);

  const handleRemove = async (id: string) => {
    try {
      await remove_favorite(id);
      setFavorites(prev => prev.filter(f => f.id !== id));
      setToast('Removed from favorites');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleRowClick = (fav: FavoriteResponse) => {
    if (fav.item_type === 'project') navigate(`/projects/${fav.item_id}`);
    else if (fav.item_type === 'marketplace_item') navigate(`/marketplace/${fav.item_id}`);
    else navigate('/worklist');
  };

  const columns: Column<FavoriteResponse>[] = [
    { key: 'item_name', header: 'Item Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.item_name}</span> },
    { key: 'item_type', header: 'Type', render: (_, row) => <span style={{ textTransform: 'capitalize' }}>{row.item_type.replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Added Date', render: (_, row) => new Date(row.created_at).toLocaleDateString() },
    { key: 'id', header: '', render: (_, row) => <button onClick={(e) => { e.stopPropagation(); handleRemove(row.id); }} style={{ background: 'none', border: 'none', color: 'var(--color-error)', cursor: 'pointer' }}>Remove</button> },
  ];

  return (
    <div className="main-container">
      <div className="page-header">
        <h1 className="page-title">Favorites</h1>
        <p className="page-subtitle">Your favorited items</p>
      </div>
      <div className="toolbar">
        <select style={{ height: 44, padding: '0 16px', border: '1px solid var(--color-text-secondary)', borderRadius: 8 }} onChange={(e) => setFilters(prev => ({ ...prev, item_type: e.target.value || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {FAVORITE_ITEM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div onClick={(e) => { const row = (e.target as HTMLElement).closest('tr'); if (row) { const idx = row.rowIndex - 1; if (favorites[idx]) handleRowClick(favorites[idx]); } }}>
        <DataTable<FavoriteResponse> data={favorites} columns={columns} loading={loading} emptyMessage="No favorites yet" />
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}