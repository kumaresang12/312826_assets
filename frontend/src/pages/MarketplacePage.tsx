import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agents, add_favorite, create_chat } from '../api-client';
import type { AgentResponse, AgentCategory } from '../types';

const CATEGORY_OPTIONS: AgentCategory[] = ['Research', 'Data Analysis', 'Support', 'Creative', 'Custom'];
const SORT_OPTIONS = ['name', 'created_at', 'usage_count'] as const;

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
  const [useAgentLoading, setUseAgentLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const fetchAgents = useCallback(async (page: number = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | boolean | undefined> = {
        page,
        page_size: 12,
        sort_by: sortBy,
        status: 'published',
      };
      if (searchTerm) params.search = searchTerm;
      if (categoryFilter) params.category = categoryFilter;
      const response = await get_agents(params);
      setAgents(response.items);
      setTotalPages(response.pagination?.total_pages || 0);
      setCurrentPage(response.pagination?.page || 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, categoryFilter, sortBy]);

  useEffect(() => {
    fetchAgents(1);
  }, [fetchAgents]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setCurrentPage(1);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCategoryChange = (value: string) => {
    setCategoryFilter(value || null);
    setCurrentPage(1);
  };

  const handleSortChange = (value: string) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  const handleFavorite = async (agent: AgentResponse) => {
    setFavoriteLoading(agent.id);
    try {
      await add_favorite({ item_type: 'agent', item_id: agent.id });
      setToast(`Added "${agent.name}" to favorites`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setFavoriteLoading(null);
    }
  };

  const handleUseAgent = async (agent: AgentResponse) => {
    setUseAgentLoading(agent.id);
    try {
      const chat = await create_chat({ agent_id: agent.id, title: `Chat with ${agent.name}` });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setToast((e as Error).message);
      setUseAgentLoading(null);
    }
  };

  const handleLoadMore = () => {
    if (currentPage < totalPages) {
      fetchAgents(currentPage + 1);
    }
  };

  const handleCardClick = (agentId: string) => {
    navigate(`/marketplace/${agentId}`);
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', paddingTop: 'calc(72px + var(--space-6))' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-accent)' }}>
            Marketplace
          </h1>
          <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-primary)', marginTop: 'var(--space-1)' }}>
            Discover and use AI agents built by the community
          </p>
        </div>

        <div className="filter-bar" style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-6)',
          alignItems: 'center'
        }}>
          <input
            type="text"
            placeholder="Search agents..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              flex: '1 1 200px',
              minWidth: '200px',
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              fontFamily: 'var(--font-family)',
              outline: 'none',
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
              fontFamily: 'var(--font-family)',
              background: 'var(--color-secondary)',
              cursor: 'pointer',
              minWidth: '150px',
            }}
          >
            <option value="">All Categories</option>
            {CATEGORY_OPTIONS.map((cat) => (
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
              fontFamily: 'var(--font-family)',
              background: 'var(--color-secondary)',
              cursor: 'pointer',
              minWidth: '150px',
            }}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                Sort by {opt === 'created_at' ? 'Date' : opt === 'usage_count' ? 'Popularity' : 'Name'}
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
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>No agents available</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Try adjusting your filters or check back later for new agents.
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
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className="agent-card"
                  style={{
                    background: 'var(--color-secondary)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: 'var(--space-4)',
                    cursor: 'pointer',
                    transition: 'box-shadow 0.2s, transform 0.2s',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-3)',
                  }}
                  onClick={() => handleCardClick(agent.id)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = 'var(--shadow-card)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = 'none';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: 'var(--radius-md)',
                      background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-gold-end))',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--color-secondary)',
                      fontSize: 'var(--font-size-lg)',
                      fontWeight: 'var(--font-weight-semibold)',
                    }}>
                      {agent.icon || agent.name.charAt(0).toUpperCase()}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleFavorite(agent);
                      }}
                      disabled={favoriteLoading === agent.id}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: favoriteLoading === agent.id ? 'wait' : 'pointer',
                        padding: 'var(--space-1)',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--color-primary)',
                        fontSize: 'var(--font-size-lg)',
                      }}
                      title="Add to favorites"
                    >
                      {favoriteLoading === agent.id ? '...' : '☆'}
                    </button>
                  </div>

                  <div>
                    <h3 style={{
                      fontSize: 'var(--font-size-lg)',
                      fontWeight: 'var(--font-weight-medium)',
                      color: 'var(--color-accent)',
                      marginBottom: 'var(--space-1)',
                    }}>
                      {agent.name}
                    </h3>
                    <p style={{
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--color-primary)',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      lineHeight: 'var(--line-height-normal)',
                    }}>
                      {agent.description || 'No description available'}
                    </p>
                  </div>

                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 'auto',
                  }}>
                    {agent.category && (
                      <span style={{
                        fontSize: 'var(--font-size-xs)',
                        padding: 'var(--space-1) var(--space-2)',
                        background: 'var(--color-light)',
                        borderRadius: 'var(--radius-full)',
                        color: 'var(--color-primary)',
                      }}>
                        {agent.category}
                      </span>
                    )}
                    <span style={{
                      fontSize: 'var(--font-size-xs)',
                      color: 'var(--color-primary)',
                    }}>
                      {agent.usage_count} uses
                    </span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUseAgent(agent);
                    }}
                    disabled={useAgentLoading === agent.id}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-4)',
                      background: useAgentLoading === agent.id ? 'var(--color-muted)' : 'var(--color-accent)',
                      color: 'var(--color-secondary)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-size-md)',
                      fontWeight: 'var(--font-weight-medium)',
                      cursor: useAgentLoading === agent.id ? 'wait' : 'pointer',
                      transition: 'background 0.2s',
                    }}
                  >
                    {useAgentLoading === agent.id ? 'Starting...' : 'Use Agent'}
                  </button>
                </div>
              ))}
            </div>

            {currentPage < totalPages && (
              <div className="pagination" style={{
                display: 'flex',
                justifyContent: 'center',
                marginTop: 'var(--space-8)',
              }}>
                <button
                  onClick={handleLoadMore}
                  style={{
                    padding: 'var(--space-3) var(--space-6)',
                    background: 'transparent',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-md)',
                    fontWeight: 'var(--font-weight-medium)',
                    color: 'var(--color-accent)',
                    cursor: 'pointer',
                    transition: 'background 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'var(--color-light)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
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
            fontSize: 'var(--font-size-md)',
          }}>
            {toast}
          </div>
        )}
      </div>
    </Layout>
  );
}