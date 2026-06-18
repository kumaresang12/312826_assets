import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agents, add_favorite } from '../api-client';
import type { AgentResponse, AgentListParams } from '../types';

const CATEGORY_OPTIONS = ['Research', 'Data Analysis', 'Support', 'Creative', 'Custom'] as const;

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fetchAgents = async (params: AgentListParams = {}, append = false) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await get_agents({
        ...params,
        status: 'published',
        page: params.page || 1,
        page_size: 12
      });
      if (append) {
        setAgents(prev => [...prev, ...res.items]);
      } else {
        setAgents(res.items);
      }
      setTotalPages(res.pagination?.total_pages || 0);
      setCurrentPage(res.pagination?.page || 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const params: AgentListParams = {};
    if (search) params.search = search;
    if (category) params.category = category as AgentListParams['category'];
    fetchAgents(params);
  }, [search, category]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleCategoryChange = (cat: string | null) => {
    setCategory(cat);
    setCurrentPage(1);
  };

  const handleFavorite = async (agent: AgentResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (favoriteIds.has(agent.id)) return;
    setFavoriteLoading(agent.id);
    try {
      await add_favorite({ entity_type: 'agent', entity_id: agent.id });
      setFavoriteIds(prev => new Set(prev).add(agent.id));
      setToast(`Added "${agent.name}" to favorites`);
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setFavoriteLoading(null);
    }
  };

  const handleLoadMore = () => {
    const nextPage = currentPage + 1;
    const params: AgentListParams = { page: nextPage };
    if (search) params.search = search;
    if (category) params.category = category as AgentListParams['category'];
    fetchAgents(params, true);
  };

  const handleAgentClick = (agent: AgentResponse) => {
    navigate(`/marketplace/${agent.id}`);
  };

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 600, color: 'var(--color-accent)', marginBottom: 'var(--space-2)' }}>
            Marketplace
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-primary)' }}>
            Discover and add published agents to your favorites
          </p>
        </div>
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <input
            type="text"
            placeholder="Search agents..."
            value={search}
            onChange={e => handleSearch(e.target.value)}
            style={{
              width: '100%',
              maxWidth: '400px',
              padding: 'var(--space-3) var(--space-4)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              fontSize: '0.875rem',
              color: 'var(--color-accent)',
              background: 'var(--color-secondary)',
              outline: 'none'
            }}
          />
        </div>
        <div className="filter-tabs" style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-6)', flexWrap: 'wrap' }}>
          <button
            onClick={() => handleCategoryChange(null)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              borderRadius: '20px',
              border: '1px solid var(--color-border)',
              background: category === null ? 'var(--color-accent)' : 'var(--color-secondary)',
              color: category === null ? 'var(--color-secondary)' : 'var(--color-accent)',
              fontSize: '0.875rem',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            All
          </button>
          {CATEGORY_OPTIONS.map(cat => (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                borderRadius: '20px',
                border: '1px solid var(--color-border)',
                background: category === cat ? 'var(--color-accent)' : 'var(--color-secondary)',
                color: category === cat ? 'var(--color-secondary)' : 'var(--color-accent)',
                fontSize: '0.875rem',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {cat}
            </button>
          ))}
        </div>
        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
            color: '#DC2626',
            marginBottom: 'var(--space-4)'
          }}>
            {error}
          </div>
        )}
        {isLoading && agents.length === 0 && (
          <div className="skeleton-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '200px',
                borderRadius: '12px',
                background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite'
              }} />
            ))}
          </div>
        )}
        {!isLoading && agents.length === 0 && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)'
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>No agents available</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Try adjusting your search or category filter.
            </p>
          </div>
        )}
        {agents.length > 0 && (
          <div className="agent-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 'var(--space-4)'
          }}>
            {agents.map(agent => (
              <div
                key={agent.id}
                className="agent-card"
                onClick={() => handleAgentClick(agent)}
                style={{
                  background: 'var(--color-secondary)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '12px',
                  padding: 'var(--space-4)',
                  cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  position: 'relative'
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)';
                  (e.currentTarget as HTMLElement).style.boxShadow = '0px 4px 16px rgba(0,0,0,0.08)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
                  (e.currentTarget as HTMLElement).style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-3)' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-gold-end))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.25rem',
                    color: 'var(--color-secondary)'
                  }}>
                    {agent.icon || agent.name.charAt(0).toUpperCase()}
                  </div>
                  <button
                    onClick={(e) => handleFavorite(agent, e)}
                    disabled={favoriteLoading === agent.id}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: favoriteIds.has(agent.id) ? 'default' : 'pointer',
                      padding: 'var(--space-1)',
                      fontSize: '1.25rem',
                      color: favoriteIds.has(agent.id) ? 'var(--color-warning)' : 'var(--color-primary)',
                      opacity: favoriteLoading === agent.id ? 0.5 : 1
                    }}
                    aria-label={favoriteIds.has(agent.id) ? 'Added to favorites' : 'Add to favorites'}
                  >
                    {favoriteIds.has(agent.id) ? '★' : '☆'}
                  </button>
                </div>
                <h3 style={{
                  fontSize: '1rem',
                  fontWeight: 600,
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-2)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {agent.name}
                </h3>
                <p style={{
                  fontSize: '0.875rem',
                  color: 'var(--color-primary)',
                  marginBottom: 'var(--space-3)',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  minHeight: '40px'
                }}>
                  {agent.description || 'No description available'}
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{
                    padding: 'var(--space-1) var(--space-2)',
                    background: 'var(--color-light)',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    color: 'var(--color-primary)',
                    fontWeight: 500
                  }}>
                    {agent.category}
                  </span>
                  {agent.model_name && (
                    <span style={{
                      fontSize: '0.75rem',
                      color: 'var(--color-primary)'
                    }}>
                      {agent.model_name}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {!isLoading && currentPage < totalPages && (
          <div style={{ textAlign: 'center', marginTop: 'var(--space-8)' }}>
            <button
              onClick={handleLoadMore}
              style={{
                padding: 'var(--space-3) var(--space-6)',
                borderRadius: '8px',
                border: '1px solid var(--color-border)',
                background: 'var(--color-secondary)',
                color: 'var(--color-accent)',
                fontSize: '0.875rem',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'background 0.15s ease'
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--color-light)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'var(--color-secondary)'}
            >
              Load More
            </button>
          </div>
        )}
        {isLoading && agents.length > 0 && (
          <div style={{ textAlign: 'center', marginTop: 'var(--space-4)', color: 'var(--color-primary)' }}>
            Loading more...
          </div>
        )}
      </div>
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 'var(--space-6)',
          right: 'var(--space-6)',
          padding: 'var(--space-3) var(--space-4)',
          background: 'var(--color-accent)',
          color: 'var(--color-secondary)',
          borderRadius: '8px',
          fontSize: '0.875rem',
          boxShadow: '0px 4px 12px rgba(0,0,0,0.15)',
          zIndex: 1000
        }}>
          {toast}
        </div>
      )}
    </Layout>
  );
}