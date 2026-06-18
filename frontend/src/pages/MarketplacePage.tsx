import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agents, add_favorite, clone_agent } from '../api-client';
import type { AgentResponse, AgentListParams } from '../types';
import { AGENT_CATEGORY_OPTIONS, AI_MODEL_OPTIONS } from '../types';

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [modelFilter, setModelFilter] = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [cloningId, setCloningId] = useState<string | null>(null);
  const [favoritingId, setFavoritingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fetchAgents = async (page: number = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: AgentListParams = {
        page,
        page_size: 12,
        status: 'Published',
      };
      if (searchTerm) params.search = searchTerm;
      if (categoryFilter) params.category = categoryFilter as AgentListParams['category'];
      if (modelFilter) params.model = modelFilter as AgentListParams['model'];
      const response = await get_agents(params);
      setAgents(response.items);
      setTotalPages(response.pagination.total_pages);
      setCurrentPage(response.pagination.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents(1);
  }, [searchTerm, categoryFilter, modelFilter]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
  };

  const handleFilterChange = (type: 'category' | 'model', value: string) => {
    if (type === 'category') {
      setCategoryFilter(value || null);
    } else {
      setModelFilter(value || null);
    }
  };

  const handleFavorite = async (agent: AgentResponse) => {
    if (favoriteIds.has(agent.id)) return;
    setFavoritingId(agent.id);
    try {
      await add_favorite({ item_type: 'agent', item_id: agent.id });
      setFavoriteIds((prev) => new Set(prev).add(agent.id));
      setToast(`Added "${agent.name}" to favorites`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setFavoritingId(null);
    }
  };

  const handleClone = async (agent: AgentResponse) => {
    setCloningId(agent.id);
    try {
      const cloned = await clone_agent(agent.id);
      setToast(`Cloned "${agent.name}" successfully`);
      navigate(`/agents/${cloned.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCloningId(null);
    }
  };

  const handleCardClick = (agent: AgentResponse) => {
    navigate(`/agents/${agent.id}`);
  };

  const handleUseAgent = (agent: AgentResponse) => {
    navigate(`/chat/new?agent=${agent.id}`);
  };

  const handleCreateAgent = () => {
    navigate('/agents/create');
  };

  const handleLoadMore = () => {
    if (currentPage < totalPages) {
      fetchAgents(currentPage + 1);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)', paddingTop: 'calc(var(--topbar-height) + var(--space-4))' }}>
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 600, color: 'var(--color-accent)', marginBottom: 'var(--space-1)' }}>Marketplace</h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-primary)' }}>Discover and use AI agents from the community</p>
          </div>
          <button
            onClick={handleCreateAgent}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: 'linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))',
              color: 'var(--color-secondary)',
              border: 'none',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Create Agent
          </button>
        </div>
        <div className="filter-bar" style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-6)', flexWrap: 'wrap' }}>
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
              borderRadius: '8px',
              fontSize: '0.875rem',
              color: 'var(--color-accent)',
              background: 'var(--color-secondary)',
              outline: 'none',
            }}
          />
          <select
            value={categoryFilter || ''}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              fontSize: '0.875rem',
              color: 'var(--color-accent)',
              background: 'var(--color-secondary)',
              cursor: 'pointer',
              minWidth: '150px',
            }}
          >
            <option value="">All Categories</option>
            {AGENT_CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            value={modelFilter || ''}
            onChange={(e) => handleFilterChange('model', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              fontSize: '0.875rem',
              color: 'var(--color-accent)',
              background: 'var(--color-secondary)',
              cursor: 'pointer',
              minWidth: '150px',
            }}
          >
            <option value="">All Models</option>
            {AI_MODEL_OPTIONS.map((model) => (
              <option key={model} value={model}>{model}</option>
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
            marginBottom: 'var(--space-4)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span>{error}</span>
            <button
              onClick={() => fetchAgents(currentPage)}
              style={{
                padding: 'var(--space-1) var(--space-3)',
                background: 'transparent',
                border: '1px solid #DC2626',
                borderRadius: '4px',
                color: '#DC2626',
                cursor: 'pointer',
                fontSize: '0.75rem',
              }}
            >
              Retry
            </button>
          </div>
        )}
        {isLoading && (
          <div className="skeleton-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '200px',
                borderRadius: '12px',
                background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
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
          </div>
        )}
        {!isLoading && agents.length > 0 && (
          <>
            <div className="agents-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className="agent-card"
                  style={{
                    background: 'var(--color-secondary)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '12px',
                    padding: 'var(--space-4)',
                    cursor: 'pointer',
                    transition: 'box-shadow 0.15s, transform 0.15s',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-3)',
                  }}
                  onClick={() => handleCardClick(agent)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0px 4px 16px rgba(0,0,0,0.08)';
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
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, var(--color-teal-start), var(--color-gold-end))',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--color-secondary)',
                      fontSize: '1.25rem',
                      fontWeight: 600,
                    }}>
                      {agent.icon || agent.name.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleFavorite(agent); }}
                        disabled={favoritingId === agent.id}
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          border: '1px solid var(--color-border)',
                          background: favoriteIds.has(agent.id) ? 'var(--color-warning)' : 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.875rem',
                          color: favoriteIds.has(agent.id) ? 'var(--color-secondary)' : 'var(--color-primary)',
                        }}
                        title="Add to favorites"
                      >
                        {favoritingId === agent.id ? '...' : '★'}
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleClone(agent); }}
                        disabled={cloningId === agent.id}
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          border: '1px solid var(--color-border)',
                          background: 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.75rem',
                          color: 'var(--color-primary)',
                        }}
                        title="Clone agent"
                      >
                        {cloningId === agent.id ? '...' : '⧉'}
                      </button>
                    </div>
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--color-accent)', marginBottom: 'var(--space-1)' }}>
                      {agent.name}
                    </h3>
                    <p style={{
                      fontSize: '0.8125rem',
                      color: 'var(--color-primary)',
                      lineHeight: 1.5,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      minHeight: '2.4em',
                    }}>
                      {agent.description || 'No description provided'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                    {agent.category && (
                      <span style={{
                        padding: 'var(--space-1) var(--space-2)',
                        background: 'var(--color-light)',
                        borderRadius: '4px',
                        fontSize: '0.6875rem',
                        color: 'var(--color-primary)',
                      }}>
                        {agent.category}
                      </span>
                    )}
                    <span style={{
                      padding: 'var(--space-1) var(--space-2)',
                      background: 'var(--color-light)',
                      borderRadius: '4px',
                      fontSize: '0.6875rem',
                      color: 'var(--color-primary)',
                    }}>
                      {agent.model}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 'var(--space-2)' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-primary)' }}>
                      {agent.usage_count} uses
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleUseAgent(agent); }}
                      style={{
                        padding: 'var(--space-1) var(--space-3)',
                        background: 'var(--color-accent)',
                        color: 'var(--color-secondary)',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      Use Agent
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {currentPage < totalPages && (
              <div className="pagination" style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-8)' }}>
                <button
                  onClick={handleLoadMore}
                  style={{
                    padding: 'var(--space-2) var(--space-6)',
                    background: 'transparent',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    color: 'var(--color-accent)',
                    cursor: 'pointer',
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
            borderRadius: '8px',
            fontSize: '0.875rem',
            boxShadow: '0px 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1000,
          }}>
            {toast}
          </div>
        )}
      </div>
    </Layout>
  );
}