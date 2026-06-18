import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agents, add_favorite, BASE } from '../api-client';
import type { AgentResponse, AgentListParams } from '../types';

const CATEGORY_OPTIONS = ['All', 'Reinvention', 'Analytics', 'Automation', 'Research', 'Custom'] as const;
const SORT_OPTIONS = [
  { value: 'created_at', label: 'Newest' },
  { value: 'name', label: 'Name' },
  { value: 'rating', label: 'Rating' },
  { value: 'usage_count', label: 'Most Used' },
] as const;

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('created_at');
  const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fetchAgents = async (params: AgentListParams = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await get_agents({
        search: params.search || searchTerm || undefined,
        category: params.category || (categoryFilter && categoryFilter !== 'All' ? categoryFilter as AgentListParams['category'] : undefined),
        sort_by: (params.sort_by || sortBy) as AgentListParams['sort_by'],
        order: 'desc',
        page: params.page || currentPage,
        page_size: 12,
        status: 'Published',
      });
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
  }, []);

  useEffect(() => {
    fetchAgents({ page: 1 });
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, sortBy]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
  };

  const handleCategoryChange = (category: string) => {
    setCategoryFilter(category === 'All' ? null : category);
  };

  const handleSortChange = (value: string) => {
    setSortBy(value);
  };

  const handleFavorite = async (agent: AgentResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteLoading(agent.id);
    try {
      await add_favorite({ item_type: 'agent', item_id: agent.id });
      setToast(`${agent.name} added to favorites`);
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setToast((err as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setFavoriteLoading(null);
    }
  };

  const handleLoadMore = () => {
    if (currentPage < totalPages) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      fetchAgents({ page: nextPage });
    }
  };

  return (
    <Layout>
      <header className="topbar">
        <div className="topbar-left">
          <img src={`${BASE}/icons/home-6.svg`} alt="logo" className="logo-icon" />
          <span className="logo-text"><span>RE</span>INVENTION.AI</span>
        </div>
        <div className="topbar-right">
          <button className="topbar-btn" aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" className="topbar-icon" />
          </button>
          <button className="topbar-btn" aria-label="Toggle theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" className="topbar-icon" />
          </button>
          <button className="topbar-btn" onClick={() => navigate('/notifications')} aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" className="topbar-icon" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <main className="page-content" style={{ padding: 'var(--space-6)', background: 'var(--color-secondary)' }}>
        {toast && (
          <div style={{
            position: 'fixed',
            top: 'var(--space-4)',
            right: 'var(--space-4)',
            padding: 'var(--space-3) var(--space-4)',
            background: 'var(--color-accent)',
            color: 'var(--color-secondary)',
            borderRadius: 'var(--radius-sm)',
            zIndex: 1000,
            fontSize: 'var(--font-caption)',
            boxShadow: '0px 4px 12px rgba(0,0,0,0.15)'
          }}>
            {toast}
          </div>
        )}
        <div className="page-header" style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: 'var(--space-6)' 
        }}>
          <div>
            <h1 style={{ 
              fontSize: '28px', 
              fontWeight: 600, 
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-1)'
            }}>
              Marketplace
            </h1>
            <p style={{ 
              fontSize: 'var(--font-caption)', 
              color: 'var(--color-primary)' 
            }}>
              Discover and use AI agents built by the community
            </p>
          </div>
          <button
            onClick={() => navigate('/agents/create')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              padding: 'var(--space-2) var(--space-4)',
              background: 'linear-gradient(135deg, var(--color-teal-start) 0%, var(--color-teal-end) 100%)',
              color: 'var(--color-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-caption)',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            Create Agent
          </button>
        </div>
        <div className="filter-section" style={{ 
          display: 'flex', 
          flexDirection: 'column',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-6)'
        }}>
          <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ flex: 1, minWidth: '200px', maxWidth: '400px' }}>
              <input
                type="text"
                placeholder="Search agents..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: 'var(--space-2) var(--space-3)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 'var(--font-caption)',
                  color: 'var(--color-accent)',
                  background: 'var(--color-secondary)',
                  outline: 'none'
                }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <span style={{ fontSize: 'var(--font-caption)', color: 'var(--color-primary)' }}>Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                style={{
                  padding: 'var(--space-2) var(--space-3)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 'var(--font-caption)',
                  color: 'var(--color-accent)',
                  background: 'var(--color-secondary)',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                {SORT_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            {CATEGORY_OPTIONS.map(cat => (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                style={{
                  padding: 'var(--space-2) var(--space-3)',
                  border: '1px solid',
                  borderColor: (categoryFilter === cat || (cat === 'All' && !categoryFilter)) 
                    ? 'var(--color-warning)' 
                    : 'var(--color-border)',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 'var(--font-caption)',
                  fontWeight: (categoryFilter === cat || (cat === 'All' && !categoryFilter)) ? 500 : 400,
                  color: (categoryFilter === cat || (cat === 'All' && !categoryFilter)) 
                    ? 'var(--color-accent)' 
                    : 'var(--color-primary)',
                  background: (categoryFilter === cat || (cat === 'All' && !categoryFilter)) 
                    ? 'rgba(255, 213, 129, 0.15)' 
                    : 'var(--color-secondary)',
                  cursor: 'pointer'
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
            color: '#DC2626',
            marginBottom: 'var(--space-4)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span>{error}</span>
            <button 
              onClick={() => fetchAgents()} 
              style={{ 
                background: 'none', 
                border: 'none', 
                color: '#DC2626', 
                textDecoration: 'underline', 
                cursor: 'pointer',
                fontSize: 'var(--font-caption)'
              }}
            >
              Retry
            </button>
          </div>
        )}
        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton-row" style={{
                  height: '200px',
                  borderRadius: 'var(--radius-md)',
                  background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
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
            <div className="agents-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 'var(--space-4)'
            }}>
              {agents.map(agent => (
                <div
                  key={agent.id}
                  className="agent-card"
                  onClick={() => navigate(`/marketplace/${agent.id}`)}
                  style={{
                    background: 'var(--color-secondary)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    padding: 'var(--space-4)',
                    cursor: 'pointer',
                    transition: 'box-shadow 0.2s ease, transform 0.2s ease',
                    position: 'relative'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0px 4px 16px rgba(0,0,0,0.08)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = 'none';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <button
                    onClick={(e) => handleFavorite(agent, e)}
                    disabled={favoriteLoading === agent.id}
                    style={{
                      position: 'absolute',
                      top: 'var(--space-3)',
                      right: 'var(--space-3)',
                      background: 'var(--color-light)',
                      border: 'none',
                      borderRadius: 'var(--radius-full)',
                      width: '32px',
                      height: '32px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      opacity: favoriteLoading === agent.id ? 0.5 : 1
                    }}
                    aria-label="Add to favorites"
                  >
                    ★
                  </button>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'linear-gradient(135deg, var(--color-teal-start) 0%, var(--color-teal-end) 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 'var(--space-3)',
                    color: 'var(--color-secondary)',
                    fontSize: '20px',
                    fontWeight: 600
                  }}>
                    {agent.avatar_url ? (
                      <img 
                        src={agent.avatar_url} 
                        alt={agent.name} 
                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} 
                      />
                    ) : (
                      agent.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <h3 style={{
                    fontSize: 'var(--font-body)',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {agent.name}
                  </h3>
                  <p style={{
                    fontSize: 'var(--font-caption)',
                    color: 'var(--color-primary)',
                    marginBottom: 'var(--space-3)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    lineHeight: '1.4',
                    minHeight: '40px'
                  }}>
                    {agent.description || 'No description available'}
                  </p>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    marginBottom: 'var(--space-3)'
                  }}>
                    <span style={{
                      padding: 'var(--space-1) var(--space-2)',
                      background: 'var(--color-light)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-overline)',
                      color: 'var(--color-primary)'
                    }}>
                      {agent.category}
                    </span>
                    {agent.rating !== null && (
                      <span style={{
                        fontSize: 'var(--font-overline)',
                        color: 'var(--color-warning)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '2px'
                      }}>
                        ★ {agent.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: 'var(--space-3)',
                    borderTop: '1px solid var(--color-border)'
                  }}>
                    <span style={{
                      fontSize: 'var(--font-overline)',
                      color: 'var(--color-primary)'
                    }}>
                      by {agent.created_by_name}
                    </span>
                    <span style={{
                      fontSize: 'var(--font-overline)',
                      color: 'var(--color-primary)'
                    }}>
                      {agent.usage_count.toLocaleString()} uses
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {currentPage < totalPages && (
              <div className="pagination" style={{
                display: 'flex',
                justifyContent: 'center',
                marginTop: 'var(--space-8)'
              }}>
                <button
                  onClick={handleLoadMore}
                  style={{
                    padding: 'var(--space-2) var(--space-6)',
                    background: 'var(--color-secondary)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-caption)',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    cursor: 'pointer'
                  }}
                >
                  Load More
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </Layout>
  );
}