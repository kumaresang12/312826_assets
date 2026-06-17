import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agents, add_favorite, BASE } from '../api-client';
import type { AgentResponse, AgentListParams } from '../types';
import { AGENT_CATEGORY_OPTIONS } from '../types';

const SORT_OPTIONS = ['name', 'rating', 'usage_count', 'created_at'] as const;

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fetchAgents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: AgentListParams = {
        page,
        page_size: 12,
        sort_by: sortBy as 'name' | 'created_at' | 'rating' | 'usage_count',
        order: 'desc'
      };
      if (searchTerm) params.search = searchTerm;
      if (categoryFilter) params.category = categoryFilter as AgentListParams['category'];
      const response = await get_agents(params);
      setAgents(response.items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, [searchTerm, categoryFilter, sortBy, page]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setPage(1);
  };

  const handleCategoryChange = (value: string) => {
    setCategoryFilter(value || null);
    setPage(1);
  };

  const handleSortChange = (value: string) => {
    setSortBy(value);
    setPage(1);
  };

  const handleFavoriteToggle = async (agent: AgentResponse) => {
    setFavoriteLoading(agent.id);
    try {
      await add_favorite({ item_type: 'agent', item_id: agent.id });
      setToast(`Added ${agent.name} to favorites`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setFavoriteLoading(null);
    }
  };

  const handleLoadMore = () => {
    if (page < totalPages) {
      setPage(page + 1);
    }
  };

  if (error && !isLoading && agents.length === 0) {
    return (
      <Layout>
        <div className="page-content" style={{ padding: 'var(--space-6)' }}>
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
            color: '#DC2626',
            marginBottom: 'var(--space-4)',
            textAlign: 'center'
          }}>
            {error}
          </div>
          <div style={{ textAlign: 'center' }}>
            <button
              onClick={() => fetchAgents()}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                background: 'var(--color-accent)',
                color: 'var(--color-secondary)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                fontSize: 'var(--font-size-md)'
              }}
            >
              Retry
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="page-header" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--space-6)'
        }}>
          <div>
            <h1 style={{
              fontSize: 'var(--font-size-2xl)',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-1)'
            }}>
              Marketplace
            </h1>
            <p style={{
              fontSize: 'var(--font-size-md)',
              color: 'var(--color-primary)'
            }}>
              Discover and explore AI agents
            </p>
          </div>
          <button
            onClick={() => navigate('/agents/create')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              padding: 'var(--space-2) var(--space-4)',
              background: 'var(--gradient-brand)',
              color: 'var(--color-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              fontSize: 'var(--font-size-md)',
              fontWeight: 'var(--font-weight-medium)'
            }}
          >
            Create Agent
          </button>
        </div>

        <div className="filter-bar" style={{
          display: 'flex',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-6)',
          flexWrap: 'wrap',
          alignItems: 'center'
        }}>
          <input
            type="text"
            placeholder="Search agents..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              flex: '1',
              minWidth: '200px',
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              background: 'var(--color-input-bg)',
              outline: 'none'
            }}
          />
          <select
            value={categoryFilter || ''}
            onChange={(e) => handleCategoryChange(e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              background: 'var(--color-input-bg)',
              cursor: 'pointer',
              minWidth: '160px'
            }}
          >
            <option value="">All Categories</option>
            {AGENT_CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              background: 'var(--color-input-bg)',
              cursor: 'pointer',
              minWidth: '140px'
            }}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'created_at' ? 'Newest' : opt === 'usage_count' ? 'Most Used' : opt.charAt(0).toUpperCase() + opt.slice(1)}
              </option>
            ))}
          </select>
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

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton-row" style={{
                  height: '200px',
                  borderRadius: 'var(--radius-lg)',
                  background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite'
                }} />
              ))}
            </div>
          </div>
        )}

        {!isLoading && agents.length === 0 && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)'
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No agents found</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Try adjusting your filters or create your first agent to get started.
            </p>
          </div>
        )}

        {!isLoading && agents.length > 0 && (
          <>
            <div className="agent-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 'var(--space-4)',
              marginBottom: 'var(--space-6)'
            }}>
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className="agent-card"
                  onClick={() => navigate(`/marketplace/${agent.id}`)}
                  style={{
                    background: 'var(--color-secondary)',
                    borderRadius: 'var(--radius-lg)',
                    boxShadow: 'var(--shadow-card)',
                    padding: 'var(--space-4)',
                    cursor: 'pointer',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    position: 'relative',
                    border: '1px solid var(--color-border)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0px 8px 32px 0px rgba(159, 190, 193, 0.15)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'var(--shadow-card)';
                  }}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFavoriteToggle(agent);
                    }}
                    disabled={favoriteLoading === agent.id}
                    style={{
                      position: 'absolute',
                      top: 'var(--space-3)',
                      right: 'var(--space-3)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 'var(--space-1)',
                      borderRadius: 'var(--radius-full)',
                      fontSize: 'var(--font-size-lg)',
                      color: favoriteLoading === agent.id ? 'var(--color-muted)' : 'var(--color-warning)'
                    }}
                    title="Add to favorites"
                  >
                    {favoriteLoading === agent.id ? '...' : '★'}
                  </button>

                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: 'var(--radius-full)',
                    background: 'var(--gradient-brand)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 'var(--space-3)',
                    overflow: 'hidden'
                  }}>
                    {agent.avatar_url ? (
                      <img src={agent.avatar_url} alt={agent.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ color: 'var(--color-secondary)', fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-lg)' }}>
                        {agent.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <h3 style={{
                    fontSize: 'var(--font-size-lg)',
                    fontWeight: 'var(--font-weight-medium)',
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {agent.name}
                  </h3>

                  <p style={{
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-primary)',
                    marginBottom: 'var(--space-3)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    minHeight: '36px'
                  }}>
                    {agent.description || 'No description available'}
                  </p>

                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    marginBottom: 'var(--space-3)'
                  }}>
                    <span style={{
                      fontSize: 'var(--font-size-xs)',
                      padding: 'var(--space-1) var(--space-2)',
                      background: 'var(--color-input-bg)',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--color-accent)'
                    }}>
                      {agent.category}
                    </span>
                    <span style={{
                      fontSize: 'var(--font-size-xs)',
                      padding: 'var(--space-1) var(--space-2)',
                      background: agent.status === 'Published' ? 'rgba(89, 192, 183, 0.15)' : 'var(--color-input-bg)',
                      borderRadius: 'var(--radius-sm)',
                      color: agent.status === 'Published' ? 'var(--color-info)' : 'var(--color-primary)'
                    }}>
                      {agent.status}
                    </span>
                  </div>

                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: 'var(--space-3)',
                    borderTop: '1px solid var(--color-border)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      <span style={{ color: 'var(--color-warning)', fontSize: 'var(--font-size-sm)' }}>★</span>
                      <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-accent)' }}>
                        {agent.rating !== null ? agent.rating.toFixed(1) : 'N/A'}
                      </span>
                    </div>
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-primary)' }}>
                      {agent.usage_count} uses
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {page < totalPages && (
              <div className="pagination" style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-4)' }}>
                <button
                  onClick={handleLoadMore}
                  style={{
                    padding: 'var(--space-2) var(--space-6)',
                    background: 'var(--color-secondary)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    fontSize: 'var(--font-size-md)',
                    color: 'var(--color-accent)',
                    fontWeight: 'var(--font-weight-medium)'
                  }}
                >
                  Load More
                </button>
              </div>
            )}
          </>
        )}

        {toast && (
          <div style={{
            position: 'fixed',
            bottom: 'var(--space-6)',
            right: 'var(--space-6)',
            padding: 'var(--space-3) var(--space-4)',
            background: 'var(--color-accent)',
            color: 'var(--color-secondary)',
            borderRadius: 'var(--radius-sm)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1000,
            fontSize: 'var(--font-size-md)'
          }}>
            {toast}
          </div>
        )}
      </div>
    </Layout>
  );
}