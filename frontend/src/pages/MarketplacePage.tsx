import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agents, add_favorite, clone_agent } from '../api-client';
import type { AgentResponse, AgentListParams } from '../types';
import { AGENT_CATEGORY_OPTIONS } from '../types';

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [search, setSearch] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [toast, setToast] = useState<string | null>(null);
  const [favoriting, setFavoriting] = useState<string | null>(null);
  const [cloning, setCloning] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const fetchAgents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: AgentListParams = {
        page: currentPage,
        page_size: 12,
        sort_by: sortBy,
        order: 'desc',
      };
      if (search) params.search = search;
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
  }, [currentPage, categoryFilter, sortBy]);

  const handleSearch = (value: string) => {
    setSearch(value);
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setCurrentPage(1);
      fetchAgents();
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleCategoryChange = (category: string | null) => {
    setCategoryFilter(category);
    setCurrentPage(1);
  };

  const handleSortChange = (value: string) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  const handleFavorite = async (agentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriting(agentId);
    try {
      await add_favorite({ item_type: 'agent', item_id: agentId });
      setToast('Added to favorites');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setFavoriting(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleClone = async (agentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCloning(agentId);
    try {
      const cloned = await clone_agent(agentId);
      setToast('Agent cloned successfully');
      setTimeout(() => {
        navigate(`/agents/${cloned.id}/instructions`);
      }, 500);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCloning(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleAgentClick = (agentId: string) => {
    navigate(`/agents/${agentId}`);
  };

  return (
    <Layout>
      <div className="home-background">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
      </div>
      <div style={{ padding: 'var(--space-6)', position: 'relative', zIndex: 1 }}>
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--color-accent)', marginBottom: 'var(--space-1)' }}>Marketplace</h1>
            <p style={{ fontSize: '14px', color: 'var(--color-primary)' }}>Browse and discover AI agents</p>
          </div>
          <button
            onClick={() => navigate('/agents/new')}
            style={{
              padding: 'var(--space-3) var(--space-4)',
              background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-teal-end))',
              color: 'var(--color-secondary)',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Create Agent
          </button>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-6)', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Search agents..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              flex: '1',
              minWidth: '200px',
              maxWidth: '320px',
              padding: 'var(--space-3) var(--space-4)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              fontSize: '14px',
              outline: 'none',
              background: 'var(--color-secondary)',
            }}
          />
          <select
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value)}
            style={{
              padding: 'var(--space-3) var(--space-4)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              fontSize: '14px',
              background: 'var(--color-secondary)',
              cursor: 'pointer',
            }}
          >
            <option value="created_at">Newest</option>
            <option value="name">Name</option>
            <option value="usage_count">Most Used</option>
          </select>
        </div>
        <div className="filter-tabs" style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-6)', flexWrap: 'wrap' }}>
          <button
            onClick={() => handleCategoryChange(null)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              border: categoryFilter === null ? '2px solid var(--color-warning)' : '1px solid var(--color-border)',
              borderRadius: '20px',
              fontSize: '13px',
              fontWeight: categoryFilter === null ? 500 : 400,
              background: categoryFilter === null ? 'rgba(70, 175, 184, 0.1)' : 'var(--color-secondary)',
              color: 'var(--color-accent)',
              cursor: 'pointer',
            }}
          >
            All
          </button>
          {AGENT_CATEGORY_OPTIONS.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                border: categoryFilter === cat ? '2px solid var(--color-warning)' : '1px solid var(--color-border)',
                borderRadius: '20px',
                fontSize: '13px',
                fontWeight: categoryFilter === cat ? 500 : 400,
                background: categoryFilter === cat ? 'rgba(70, 175, 184, 0.1)' : 'var(--color-secondary)',
                color: 'var(--color-accent)',
                cursor: 'pointer',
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
            marginBottom: 'var(--space-4)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span>{error}</span>
            <button
              onClick={fetchAgents}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                background: 'var(--color-accent)',
                color: 'var(--color-secondary)',
                border: 'none',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Retry
            </button>
          </div>
        )}
        {isLoading && (
          <div className="skeleton-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-6)' }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '200px',
                borderRadius: '12px',
                background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite',
              }} />
            ))}
          </div>
        )}
        {!isLoading && agents.length === 0 && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)',
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No agents found</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Try adjusting your filters or create your first agent to get started.
            </p>
            <button
              onClick={() => navigate('/agents/new')}
              style={{
                marginTop: 'var(--space-4)',
                padding: 'var(--space-3) var(--space-6)',
                background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-teal-end))',
                color: 'var(--color-secondary)',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Create Agent
            </button>
          </div>
        )}
        {!isLoading && agents.length > 0 && (
          <div className="agent-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-6)' }}>
            {agents.map((agent) => (
              <div
                key={agent.id}
                className="agent-card"
                onClick={() => handleAgentClick(agent.id)}
                style={{
                  background: 'var(--color-secondary)',
                  borderRadius: '12px',
                  boxShadow: '0px 4px 27px 0px var(--color-card-shadow)',
                  padding: 'var(--space-5)',
                  cursor: 'pointer',
                  transition: 'transform 0.15s, box-shadow 0.15s',
                  position: 'relative',
                  border: '1px solid var(--color-border)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0px 6px 32px 0px rgba(159, 190, 193, 0.14)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0px 4px 27px 0px var(--color-card-shadow)';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-teal-end))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '20px',
                    fontWeight: 600,
                    color: 'var(--color-secondary)',
                    flexShrink: 0,
                  }}>
                    {agent.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{
                      fontSize: '16px',
                      fontWeight: 500,
                      color: 'var(--color-accent)',
                      marginBottom: 'var(--space-1)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {agent.name}
                    </h3>
                    {agent.category && (
                      <span style={{
                        fontSize: '12px',
                        color: 'var(--color-warning)',
                        fontWeight: 500,
                      }}>
                        {agent.category}
                      </span>
                    )}
                  </div>
                </div>
                <p style={{
                  fontSize: '13px',
                  color: 'var(--color-primary)',
                  lineHeight: 1.5,
                  marginBottom: 'var(--space-4)',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  minHeight: '39px',
                }}>
                  {agent.description || 'No description available'}
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                    <span style={{
                      fontSize: '11px',
                      padding: 'var(--space-1) var(--space-2)',
                      background: agent.status === 'Published' ? 'rgba(70, 175, 184, 0.1)' : 'var(--color-light)',
                      color: agent.status === 'Published' ? 'var(--color-warning)' : 'var(--color-primary)',
                      borderRadius: '4px',
                      fontWeight: 500,
                    }}>
                      {agent.status}
                    </span>
                    {agent.usage_count !== undefined && (
                      <span style={{ fontSize: '11px', color: 'var(--color-primary)' }}>
                        {agent.usage_count} uses
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <button
                      onClick={(e) => handleFavorite(agent.id, e)}
                      disabled={favoriting === agent.id}
                      style={{
                        padding: 'var(--space-2)',
                        background: 'transparent',
                        border: '1px solid var(--color-border)',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        color: favoriting === agent.id ? 'var(--color-warning)' : 'var(--color-primary)',
                      }}
                      title="Add to favorites"
                    >
                      {favoriting === agent.id ? '...' : '♡'}
                    </button>
                    <button
                      onClick={(e) => handleClone(agent.id, e)}
                      disabled={cloning === agent.id}
                      style={{
                        padding: 'var(--space-2) var(--space-3)',
                        background: 'var(--color-light)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: 500,
                        color: 'var(--color-accent)',
                      }}
                      title="Clone agent"
                    >
                      {cloning === agent.id ? 'Cloning...' : 'Clone'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {!isLoading && totalPages > 1 && (
          <div className="pagination-bar" style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 'var(--space-2)',
            marginTop: 'var(--space-8)',
          }}>
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                background: 'var(--color-secondary)',
                color: currentPage === 1 ? 'var(--color-muted)' : 'var(--color-accent)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                fontSize: '14px',
              }}
            >
              Previous
            </button>
            <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
              {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
                let pageNum: number;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => handlePageChange(pageNum)}
                    style={{
                      width: '36px',
                      height: '36px',
                      border: currentPage === pageNum ? '2px solid var(--color-warning)' : '1px solid var(--color-border)',
                      borderRadius: '6px',
                      background: currentPage === pageNum ? 'rgba(70, 175, 184, 0.1)' : 'var(--color-secondary)',
                      color: 'var(--color-accent)',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: currentPage === pageNum ? 500 : 400,
                    }}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                background: 'var(--color-secondary)',
                color: currentPage === totalPages ? 'var(--color-muted)' : 'var(--color-accent)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                fontSize: '14px',
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 'var(--space-6)',
          right: 'var(--space-6)',
          padding: 'var(--space-3) var(--space-5)',
          background: 'var(--color-accent)',
          color: 'var(--color-secondary)',
          borderRadius: '8px',
          fontSize: '14px',
          fontWeight: 500,
          boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.15)',
          zIndex: 100,
        }}>
          {toast}
        </div>
      )}
    </Layout>
  );
}