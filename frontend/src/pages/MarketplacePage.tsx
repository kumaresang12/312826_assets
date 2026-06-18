import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agents, add_favorite } from '../api-client';
import type { AgentResponse, AgentListParams } from '../types';
import { AGENT_CATEGORY_OPTIONS } from '../types';

const SORT_OPTIONS = ['name', 'created_at', 'rating', 'usage_count'] as const;

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fetchAgents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: AgentListParams = {
        page: currentPage,
        page_size: 12,
        sort_by: sortBy as AgentListParams['sort_by'],
        order: 'desc'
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
  }, [currentPage, search, categoryFilter, sortBy]);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleCategoryChange = (value: string) => {
    setCategoryFilter(value || null);
    setCurrentPage(1);
  };

  const handleSortChange = (value: string) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  const handleFavorite = async (e: React.MouseEvent, agent: AgentResponse) => {
    e.stopPropagation();
    setFavoriteLoading(agent.id);
    try {
      await add_favorite({ item_type: 'agent', item_id: agent.id });
      setToast(`${agent.name} added to favorites`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setFavoriteLoading(null);
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-accent)', marginBottom: 'var(--space-1)' }}>Marketplace</h1>
            <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-primary)' }}>Discover and explore AI agents</p>
          </div>
          <button
            onClick={() => navigate('/agents/create')}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: 'linear-gradient(90deg, var(--color-teal-start), var(--color-teal-end))',
              color: 'var(--color-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              fontWeight: 'var(--font-weight-medium)',
              cursor: 'pointer'
            }}
          >
            Create Agent
          </button>
        </div>

        <div className="filter-bar" style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-6)', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search agents..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              flex: '1',
              minWidth: '200px',
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              outline: 'none',
              background: 'var(--color-secondary)'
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
              background: 'var(--color-secondary)',
              cursor: 'pointer',
              minWidth: '150px'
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
              background: 'var(--color-secondary)',
              cursor: 'pointer',
              minWidth: '150px'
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
          <div className="skeleton-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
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
          <div className="agents-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
            {agents.map((agent) => (
              <div
                key={agent.id}
                onClick={() => navigate(`/marketplace/${agent.id}`)}
                style={{
                  background: 'var(--color-secondary)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-lg)',
                  padding: 'var(--space-4)',
                  cursor: 'pointer',
                  transition: 'box-shadow 0.2s ease, transform 0.2s ease',
                  boxShadow: '0px 2px 8px 0px var(--color-card-shadow)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0px 4px 16px 0px var(--color-card-shadow)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0px 2px 8px 0px var(--color-card-shadow)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-3)' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'linear-gradient(135deg, var(--color-brand), var(--color-warning))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--color-secondary)',
                    fontSize: 'var(--font-size-lg)',
                    fontWeight: 'var(--font-weight-semibold)'
                  }}>
                    {agent.icon || agent.name.charAt(0).toUpperCase()}
                  </div>
                  <button
                    onClick={(e) => handleFavorite(e, agent)}
                    disabled={favoriteLoading === agent.id}
                    style={{
                      background: 'transparent',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-full)',
                      width: '32px',
                      height: '32px',
                      cursor: favoriteLoading === agent.id ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 'var(--font-size-md)',
                      color: 'var(--color-warning)'
                    }}
                  >
                    {favoriteLoading === agent.id ? '...' : '★'}
                  </button>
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
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  minHeight: '36px'
                }}>
                  {agent.description || 'No description available'}
                </p>
                <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginBottom: 'var(--space-3)' }}>
                  {agent.category && (
                    <span style={{
                      padding: 'var(--space-1) var(--space-2)',
                      background: 'var(--color-light)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-size-xs)',
                      color: 'var(--color-accent)'
                    }}>
                      {agent.category}
                    </span>
                  )}
                  <span style={{
                    padding: 'var(--space-1) var(--space-2)',
                    background: agent.status === 'published' ? 'rgba(89, 192, 183, 0.1)' : 'var(--color-light)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-xs)',
                    color: agent.status === 'published' ? 'var(--color-info)' : 'var(--color-primary)'
                  }}>
                    {agent.status}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)', paddingTop: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                    <span style={{ color: 'var(--color-highlight)', fontSize: 'var(--font-size-sm)' }}>★</span>
                    <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-accent)' }}>
                      {agent.rating !== null ? agent.rating.toFixed(1) : 'N/A'}
                    </span>
                  </div>
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-primary)' }}>
                    {agent.usage_count} uses
                  </span>
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-primary)' }}>
                    {agent.model}
                  </span>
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
            marginTop: 'var(--space-6)'
          }}>
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-secondary)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.5 : 1,
                fontSize: 'var(--font-size-md)'
              }}
            >
              Previous
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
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
                    padding: 'var(--space-2) var(--space-3)',
                    border: currentPage === pageNum ? 'none' : '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    background: currentPage === pageNum ? 'linear-gradient(90deg, var(--color-teal-start), var(--color-teal-end))' : 'var(--color-secondary)',
                    color: currentPage === pageNum ? 'var(--color-secondary)' : 'var(--color-accent)',
                    cursor: 'pointer',
                    fontSize: 'var(--font-size-md)',
                    minWidth: '40px'
                  }}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-secondary)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.5 : 1,
                fontSize: 'var(--font-size-md)'
              }}
            >
              Next
            </button>
          </div>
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
            boxShadow: '0px 4px 16px rgba(0,0,0,0.15)',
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