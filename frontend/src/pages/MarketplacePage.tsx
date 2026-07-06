import React, { useState, useEffect, useCallback } from 'react';
import { BASE, list_marketplace_solutions } from '../api-client';
import { MARKETPLACE_CATEGORY_OPTIONS } from '../types';
import type { MarketplaceSolutionListResponse, MarketplaceSolutionListParams, MarketplaceCategory } from '../types';

const CATEGORY_LABELS: Record<MarketplaceCategory, string> = {
  sap: 'SAP',
  analytics: 'Analytics',
  integration: 'Integration',
  automation: 'Automation',
  custom: 'Custom'
};

export default function MarketplacePage() {
  const [solutions, setSolutions] = useState<MarketplaceSolutionListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<MarketplaceCategory | ''>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadSolutions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: MarketplaceSolutionListParams = {
        page,
        page_size: pageSize
      };
      if (search) params.search = search;
      if (selectedCategory) params.category = selectedCategory;
      const data = await list_marketplace_solutions(params);
      setSolutions(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, page, pageSize]);

  useEffect(() => {
    loadSolutions();
  }, [loadSolutions]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  const totalPages = solutions?.pagination.total_pages || 1;
  const totalItems = solutions?.pagination.total_items || 0;
  const startItem = totalItems > 0 ? (page - 1) * pageSize + 1 : 0;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="marketplace-page">
      <div className="marketplace-header-section">
        <h1 className="marketplace-title">Marketplace</h1>
        <p className="marketplace-subtitle">Browse solutions and templates</p>
      </div>
      <div className="marketplace-toolbar">
        <div className="marketplace-search-wrapper">
          <img src={`${BASE}/icons/svg-58.svg`} alt="Search" className="marketplace-search-icon" />
          <input
            type="text"
            className="marketplace-search-input"
            placeholder="Search solutions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="marketplace-filter-select-wrapper">
          <select
            className="marketplace-filter-select"
            value={selectedCategory}
            onChange={(e) => { setSelectedCategory(e.target.value as MarketplaceCategory | ''); setPage(1); }}
          >
            <option value="">All Categories</option>
            {MARKETPLACE_CATEGORY_OPTIONS.map(cat => (
              <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
            ))}
          </select>
          <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="marketplace-filter-select-icon" />
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading-spinner"><span className="loading-text">Loading...</span></div>
      ) : solutions?.data && solutions.data.length > 0 ? (
        <>
          <div className="marketplace-grid">
            {solutions.data.map(solution => (
              <div className="marketplace-card" key={solution.id}>
                <div className="marketplace-card-icon">
                  {solution.icon_url ? (
                    <img src={solution.icon_url} alt={solution.name} className="marketplace-card-img" />
                  ) : (
                    <img src={`${BASE}/icons/svg-36.svg`} alt={solution.name} className="marketplace-card-img" />
                  )}
                </div>
                <div className="marketplace-card-content">
                  <h3 className="marketplace-card-title">{solution.name}</h3>
                  <p className="marketplace-card-description">{solution.description || 'No description available'}</p>
                  <div className="marketplace-card-footer">
                    <span className="marketplace-card-category">{CATEGORY_LABELS[solution.category]}</span>
                    {solution.is_featured && <span className="marketplace-card-featured">Featured</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="marketplace-pagination">
            <div className="marketplace-pagination-info">
              <span className="marketplace-pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
              <div className="marketplace-page-size">
                <span className="marketplace-page-size-label">Results per page</span>
                <div className="marketplace-page-size-select-wrapper">
                  <select
                    className="marketplace-page-size-select"
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  >
                    <option value={12}>12</option>
                    <option value={24}>24</option>
                    <option value={48}>48</option>
                  </select>
                  <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="marketplace-page-size-icon" />
                </div>
              </div>
            </div>
            <div className="marketplace-pagination-controls">
              <button
                className="marketplace-pagination-btn prev"
                type="button"
                disabled={page === 1}
                onClick={() => setPage(prev => Math.max(1, prev - 1))}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="Prev" style={{ width: 16, height: 16 }} />
              </button>
              {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  className={`marketplace-pagination-btn num ${page === p ? 'active' : ''}`}
                  type="button"
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
              <button
                className="marketplace-pagination-btn next"
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="Next" style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="empty-state">No solutions found.</div>
      )}
    </div>
  );
}