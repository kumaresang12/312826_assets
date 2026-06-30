import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_marketplace_agents, add_favorite, remove_favorite, list_favorites } from '../api-client';
import { MODEL_TYPE_OPTIONS, TEMPLATE_TYPE_OPTIONS } from '../types';
import type { MarketplaceAgentResponse, MarketplaceListParams, FavoriteResponse, ModelType, TemplateType } from '../types';

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<MarketplaceAgentResponse[]>([]);
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MarketplaceListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: MarketplaceListParams) => {
    setLoading(true);
    try {
      const [agentRes, favRes] = await Promise.all([
        list_marketplace_agents({ ...params, page }),
        list_favorites({ page_size: 100 })
      ]);
      setAgents(agentRes.items);
      setTotalPages(agentRes.total_pages);
      setFavorites(favRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters({ ...filters, search: value || undefined });
      setPage(1);
    }, 300);
    setDebounce(t);
  };

  const handleToggleFavorite = async (agent: MarketplaceAgentResponse, e: React.MouseEvent) => {
    e.stopPropagation();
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

  const isFavorited = (agentId: string) => favorites.some(f => f.agent_id === agentId);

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
      <h1 className="page-title" style={{ marginBottom: '1.5rem' }}>Marketplace</h1>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Search agents..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Model</label>
          <select value={filters.model_type || ''} onChange={e => { setFilters({ ...filters, model_type: e.target.value as ModelType || undefined }); setPage(1); }}>
            <option value="">All Models</option>
            {MODEL_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Template</label>
          <select value={filters.template_type || ''} onChange={e => { setFilters({ ...filters, template_type: e.target.value as TemplateType || undefined }); setPage(1); }}>
            <option value="">All Templates</option>
            {TEMPLATE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Min Price</label>
          <input type="number" min="0" step="0.01" placeholder="0" onBlur={e => { setFilters({ ...filters, min_price: e.target.value ? parseFloat(e.target.value) : undefined }); setPage(1); }} />
        </div>
        <div className="filter-group">
          <label>Max Price</label>
          <input type="number" min="0" step="0.01" placeholder="100" onBlur={e => { setFilters({ ...filters, max_price: e.target.value ? parseFloat(e.target.value) : undefined }); setPage(1); }} />
        </div>
      </div>
      {loading ? (
        <div className="card">Loading agents...</div>
      ) : agents.length === 0 ? (
        <div className="empty-state">
          <p>No agents found in the marketplace.</p>
          <button className="btn btn-primary" onClick={() => navigate('/agents/create')}>Create Your First Agent</button>
        </div>
      ) : (
        <>
          <div className="agent-grid">
            {agents.map(agent => (
              <div key={agent.id} className="agent-card" onClick={() => navigate(`/marketplace/${agent.id}`)}>
                <div className="agent-card-header">
                  <div className="agent-icon">{agent.icon_url ? <img src={agent.icon_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius)' }} /> : '🤖'}</div>
                  <div style={{ flex: 1 }}>
                    <div className="agent-name">{agent.name}</div>
                    <div className="agent-rating">⭐ {agent.rating?.toFixed(1) || 'N/A'}</div>
                  </div>
                  <button className={`favorite-btn ${isFavorited(agent.id) ? 'active' : ''}`} onClick={e => handleToggleFavorite(agent, e)}>
                    {isFavorited(agent.id) ? '❤️' : '🤍'}
                  </button>
                </div>
                <div className="agent-card-body">
                  <div className="agent-desc">{agent.description || 'No description'}</div>
                  <div className="badge-row">
                    {getTemplatePill(agent.template_type)}
                    {getModelPill(agent.model_type)}
                  </div>
                </div>
                <div className="agent-card-footer">
                  <div className="agent-price">${agent.price?.toFixed(2) || '0.00'}</div>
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