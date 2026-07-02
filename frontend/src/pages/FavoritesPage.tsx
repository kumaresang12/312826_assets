import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_favorites, remove_favorite } from '../api-client';
import type { FavoriteResponse, FavoriteListParams, TemplateType, ModelType } from '../types';

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadData = async (params: FavoriteListParams) => {
    setLoading(true);
    try {
      const res = await list_favorites(params);
      setFavorites(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData({ page });
  }, [page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleRemove = async (favId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await remove_favorite(favId);
      setFavorites(favorites.filter(f => f.id !== favId));
      setToast('Removed from favorites');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getTemplatePill = (t: TemplateType) => {
    const map: Record<TemplateType, string> = { news_digest: 'pill-blue', data_analyst: 'pill-purple', support_agent: 'pill-green', researcher: 'pill-orange', custom: 'pill-gray' };
    return <span className={`pill ${map[t]}`}>{t.replace('_', ' ')}</span>;
  };

  const getModelPill = (m: ModelType) => {
    const map: Record<ModelType, string> = { 'gpt-5.4': 'pill-indigo', 'gpt-5.3': 'pill-blue', 'gpt-40': 'pill-cyan', 'claude-sonnet': 'pill-purple' };
    return <span className={`pill ${map[m]}`}>{m}</span>;
  };

  return (
    <div>
      <h1 className="page-title" style={{ marginBottom: '1.5rem' }}>Favorites</h1>
      {loading ? (
        <div className="card">Loading favorites...</div>
      ) : favorites.length === 0 ? (
        <div className="empty-state">
          <p>No favorites yet.</p>
          <button className="btn btn-primary" onClick={() => navigate('/marketplace')}>Browse Marketplace</button>
        </div>
      ) : (
        <>
          <div className="agent-grid">
            {favorites.map(fav => (
              <div key={fav.id} className="agent-card" onClick={() => navigate(`/marketplace/${fav.agent_id}`)}>
                <div className="agent-card-header">
                  <div className="agent-icon">{fav.agent?.icon_url ? <img src={fav.agent.icon_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius)' }} /> : '🤖'}</div>
                  <div style={{ flex: 1 }}>
                    <div className="agent-name">{fav.agent?.name || 'Unknown Agent'}</div>
                    <div className="agent-rating">⭐ {fav.agent?.rating?.toFixed(1) || 'N/A'}</div>
                  </div>
                  <button className="favorite-btn active" onClick={e => handleRemove(fav.id, e)}>❤️</button>
                </div>
                <div className="agent-card-body">
                  <div className="agent-desc">{fav.agent?.description || 'No description'}</div>
                  <div className="badge-row">
                    {fav.agent?.template_type && getTemplatePill(fav.agent.template_type)}
                    {fav.agent?.model_type && getModelPill(fav.agent.model_type)}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="pagination">
              <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}