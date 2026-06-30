import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_marketplace_agent, add_favorite, list_favorites, remove_favorite } from '../api-client';
import type { MarketplaceAgentResponse, FavoriteResponse, TemplateType, ModelType } from '../types';

export default function MarketplaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<MarketplaceAgentResponse | null>(null);
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [agentData, favData] = await Promise.all([
          get_marketplace_agent(id),
          list_favorites({ page_size: 100 })
        ]);
        setAgent(agentData);
        setFavorites(favData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const isFavorited = agent ? favorites.some(f => f.agent_id === agent.id) : false;

  const handleToggleFavorite = async () => {
    if (!agent) return;
    const existingFav = favorites.find(f => f.agent_id === agent.id);
    try {
      if (existingFav) {
        await remove_favorite(existingFav.id);
        setFavorites(favorites.filter(f => f.id !== existingFav.id));
        setToast('Removed from favorites');
      } else {
        const newFav = await add_favorite({ agent_id: agent.id });
        setFavorites([...favorites, newFav]);
        setToast('Added to favorites');
      }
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

  if (loading) return <div className="card">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!agent) return <div className="card">Agent not found</div>;

  return (
    <div className="detail-page">
      <a className="back-link" onClick={() => navigate('/marketplace')} style={{ cursor: 'pointer' }}>← Back to Marketplace</a>
      <div className="card">
        <div className="detail-header">
          <div className="detail-icon">{agent.icon_url ? <img src={agent.icon_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-lg)' }} /> : '🤖'}</div>
          <div className="detail-info">
            <div className="detail-name">{agent.name}</div>
            <div className="detail-desc">{agent.description || 'No description available.'}</div>
            <div className="badge-row" style={{ marginTop: '1rem' }}>
              {getTemplatePill(agent.template_type)}
              {getModelPill(agent.model_type)}
            </div>
          </div>
        </div>
        <div className="detail-meta">
          <div className="meta-item">
            <div className="meta-label">Price</div>
            <div className="meta-value">${agent.price?.toFixed(2) || '0.00'}</div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Rating</div>
            <div className="meta-value">⭐ {agent.rating?.toFixed(1) || 'N/A'}</div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Created</div>
            <div className="meta-value">{new Date(agent.created_at).toLocaleDateString()}</div>
          </div>
        </div>
        <div style={{ marginTop: '1.5rem' }}>
          <button className={`btn ${isFavorited ? 'btn-danger' : 'btn-primary'}`} onClick={handleToggleFavorite}>
            {isFavorited ? '❤️ Remove from Favorites' : '🤍 Add to Favorites'}
          </button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}