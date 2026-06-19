import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_marketplace_agents, install_marketplace_agent } from '../api-client';
import type { MarketplaceAgentResponse } from '../types';
import './MarketplacePage.css';

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<MarketplaceAgentResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('downloads');
  const [toast, setToast] = useState<string | null>(null);
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);

  const fetchAgents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page: currentPage,
        page_size: 12,
        sort_by: sortBy as 'name' | 'rating' | 'downloads' | 'created_at',
        order: 'desc'
      };
      if (searchTerm) params.search = searchTerm;
      if (categoryFilter) params.category = categoryFilter;
      const response = await get_marketplace_agents(params);
      setAgents(response.items);
      setTotalPages(response.pagination?.total_pages || 1);
      const uniqueCategories = [...new Set(response.items.map(a => a.category).filter(Boolean))];
      if (uniqueCategories.length > 0 && categories.length === 0) {
        setCategories(uniqueCategories);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, [currentPage, searchTerm, categoryFilter, sortBy]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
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

  const handleInstall = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Install this agent?')) return;
    setInstallingId(id);
    try {
      await install_marketplace_agent(id);
      setToast('Agent installed successfully');
      fetchAgents();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setInstallingId(null);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleCardClick = (id: string) => {
    navigate(`/marketplace/${id}`);
  };

  const renderStars = (rating: number) => {
    const fullStars = Math.floor(rating);
    const hasHalf = rating - fullStars >= 0.5;
    const stars = [];
    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<span key={i} className="star filled">★</span>);
      } else if (i === fullStars && hasHalf) {
        stars.push(<span key={i} className="star half">★</span>);
      } else {
        stars.push(<span key={i} className="star">★</span>);
      }
    }
    return stars;
  };

  return (
    <Layout>
      <div className="marketplace-page">
        <div className="page-header">
          <h1 className="page-title">Marketplace</h1>
          <p className="page-subtitle">Discover and install pre-built agents</p>
        </div>

        <div className="filter-bar">
          <div className="search-wrapper">
            <input
              type="text"
              className="search-input"
              placeholder="Search agents..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <select
              className="filter-select"
              value={categoryFilter || ''}
              onChange={(e) => handleCategoryChange(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <select
              className="filter-select"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
            >
              <option value="downloads">Most Downloaded</option>
              <option value="rating">Highest Rated</option>
              <option value="name">Name</option>
              <option value="created_at">Newest</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
            <button className="retry-btn" onClick={fetchAgents}>Retry</button>
          </div>
        )}

        {isLoading && (
          <div className="skeleton-container">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton-card" />
            ))}
          </div>
        )}

        {!isLoading && agents.length === 0 && !error && (
          <div className="empty-state">
            <p className="empty-title">No agents found</p>
            <p className="empty-subtitle">Try adjusting your filters or search term.</p>
          </div>
        )}

        {!isLoading && agents.length > 0 && (
          <div className="agent-grid">
            {agents.map(agent => (
              <div
                key={agent.id}
                className="agent-card"
                onClick={() => handleCardClick(agent.id)}
              >
                <div className="agent-card-header">
                  <div className="agent-icon">{agent.icon || '🤖'}</div>
                  <div className="agent-meta">
                    <span className="agent-category">{agent.category}</span>
                  </div>
                </div>
                <div className="agent-card-body">
                  <h3 className="agent-name">{agent.name}</h3>
                  <p className="agent-description">{agent.description}</p>
                </div>
                <div className="agent-card-footer">
                  <div className="agent-stats">
                    <div className="agent-rating">
                      {renderStars(agent.rating)}
                      <span className="rating-value">{agent.rating.toFixed(1)}</span>
                    </div>
                    <span className="agent-downloads">{agent.downloads.toLocaleString()} downloads</span>
                  </div>
                  <div className="agent-author">by {agent.author}</div>
                  <button
                    className={`install-btn ${agent.is_installed ? 'installed' : ''}`}
                    onClick={(e) => handleInstall(agent.id, e)}
                    disabled={installingId === agent.id || agent.is_installed}
                  >
                    {installingId === agent.id ? 'Installing...' : agent.is_installed ? 'Installed' : 'Install'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && totalPages > 1 && (
          <div className="pagination-bar">
            <button
              className="pagination-btn"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              Previous
            </button>
            <div className="pagination-pages">
              {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
                const pageNum = i + 1;
                return (
                  <button
                    key={pageNum}
                    className={`pagination-page ${currentPage === pageNum ? 'active' : ''}`}
                    onClick={() => handlePageChange(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
              {totalPages > 5 && <span className="pagination-ellipsis">...</span>}
            </div>
            <button
              className="pagination-btn"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next
            </button>
          </div>
        )}

        {toast && (
          <div className="toast">{toast}</div>
        )}
      </div>
    </Layout>
  );
}