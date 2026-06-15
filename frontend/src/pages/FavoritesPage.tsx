import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_favorites, remove_project_from_favorites } from '../api-client';
import type { FavoriteResponse } from '../types';

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_favorites();
        setFavorites(data.items);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const handleRemove = async (projectId: string) => {
    if (!window.confirm('Remove from favorites?')) return;
    try {
      await remove_project_from_favorites(projectId);
      setFavorites(prev => prev.filter(f => f.project_id !== projectId));
    } catch { /* ignore */ }
  };

  if (loading) return <div className="page-loading">Loading favorites...</div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Favorites</h1>
        <p className="page-subtitle">Your favorite projects</p>
      </div>
      {favorites.length === 0 ? (
        <div className="empty-state"><span className="empty-state-text">No favorites yet</span></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {favorites.map(f => (
            <div key={f.id} style={{ background: '#fff', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ cursor: 'pointer' }} onClick={() => navigate(`/projects/${f.project_id}`)}>
                <div style={{ fontWeight: 500, color: 'var(--color-secondary)' }}>{f.project_name}</div>
                <div style={{ fontSize: 13, color: 'var(--color-primary)' }}>{f.client_name}</div>
              </div>
              <button onClick={() => handleRemove(f.project_id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-error)', fontSize: 12 }}>Remove</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}