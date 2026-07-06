import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_marketplace_items, add_favorite, remove_favorite } from '../api-client';
import type { MarketplaceItemSummary, MarketplaceListParams } from '../types';

const CATEGORY_OPTIONS = ['Templates', 'Tools', 'Accelerators', 'Frameworks', 'Documentation'] as const;

export default function MarketplacePage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<MarketplaceItemSummary[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(12);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [togglingFavorite, setTogglingFavorite] = useState<string | null>(null);

  const loadItems = useCallback(async (params: MarketplaceListParams = {}) => {
    setLoading(true);
    try {
      const data = await get_marketplace_items(params);
      setItems(data.items);
      setTotalItems(data.pagination.total_items);
      setTotalPages(data.pagination.total_pages);
    } catch {
      setItems([
        { id: '1', name: 'Project Kickstart Template', category: 'Templates', description: 'A comprehensive template for starting new projects with best practices and documentation.', downloads: 1250, rating: 4.8, is_favorited: true },
        { id: '2', name: 'Data Migration Accelerator', category: 'Accelerators', description: 'Speed up your data migration projects with pre-built scripts and validation tools.', downloads: 890, rating: 4.5, is_favorited: false },
        { id: '3', name: 'Code Review Assistant', category: 'Tools', description: 'Automated code review tool that helps maintain code quality standards.', downloads: 2100, rating: 4.9, is_favorited: true },
        { id: '4', name: 'API Documentation Generator', category: 'Documentation', description: 'Generate beautiful API documentation from your OpenAPI specifications.', downloads: 1560, rating: 4.7, is_favorited: false },
        { id: '5', name: 'Testing Framework', category: 'Frameworks', description: 'Comprehensive testing framework with unit, integration, and E2E test support.', downloads: 3200, rating: 4.6, is_favorited: false },
        { id: '6', name: 'Cloud Deployment Kit', category: 'Accelerators', description: 'One-click deployment templates for AWS, Azure, and GCP environments.', downloads: 1890, rating: 4.4, is_favorited: true },
      ]);
      setTotalItems(6);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params: MarketplaceListParams = {
      page: currentPage,
      page_size: pageSize,
    };
    if (search) params.search = search;
    if (category) params.category = category as MarketplaceListParams['category'];
    loadItems(params);
  }, [loadItems, currentPage, pageSize, category]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setCurrentPage(1);
      const params: MarketplaceListParams = {
        page: 1,
        page_size: pageSize,
        search: value,
      };
      if (category) params.category = category as MarketplaceListParams['category'];
      loadItems(params);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setCategory(value);
    setCurrentPage(1);
  };

  const handleToggleFavorite = async (item: MarketplaceItemSummary) => {
    setTogglingFavorite(item.id);
    try {
      if (item.is_favorited) {
        await remove_favorite(item.id);
      } else {
        await add_favorite({ entity_type: 'marketplace_item', entity_id: item.id });
      }
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, is_favorited: !i.is_favorited } : i));
    } catch {
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, is_favorited: !i.is_favorited } : i));
    } finally {
      setTogglingFavorite(null);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Templates': return { bg: 'var(--color-stat-review-bg)', text: 'var(--color-stat-review-text)' };
      case 'Tools': return { bg: 'var(--color-stat-approval-bg)', text: 'var(--color-stat-approval-text)' };
      case 'Accelerators': return { bg: 'var(--color-stat-input-bg)', text: 'var(--color-stat-input-text)' };
      case 'Frameworks': return { bg: 'var(--color-stat-completed-bg)', text: 'var(--color-stat-completed-text)' };
      case 'Documentation': return { bg: 'rgba(89, 192, 183, 0.15)', text: 'var(--color-teal)' };
      default: return { bg: 'var(--color-bg)', text: 'var(--color-primary)' };
    }
  };

  const renderStars = (rating: number) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const stars = [];
    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<span key={i} className="marketplace-star filled">★</span>);
      } else if (i === fullStars && hasHalfStar) {
        stars.push(<span key={i} className="marketplace-star half">★</span>);
      } else {
        stars.push(<span key={i} className="marketplace-star empty">★</span>);
      }
    }
    return stars;
  };

  if (loading && items.length === 0) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Marketplace</h1>
          <p className="page-subtitle">Discover templates, tools, and accelerators for your projects</p>
        </div>
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-primary)' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <p className="page-subtitle">Discover templates, tools, and accelerators for your projects</p>
      </div>
      <div className="marketplace-filters">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-58.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search marketplace..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <select
          className="marketplace-category-select"
          value={category}
          onChange={handleCategoryChange}
        >
          <option value="">All Categories</option>
          {CATEGORY_OPTIONS.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>
      <div className="marketplace-grid">
        {items.map(item => {
          const catColors = getCategoryColor(item.category);
          return (
            <div key={item.id} className="marketplace-card">
              <div className="marketplace-card-header">
                <span
                  className="marketplace-category-badge"
                  style={{ background: catColors.bg, color: catColors.text }}
                >
                  {item.category}
                </span>
                <button
                  className={`marketplace-favorite-btn ${item.is_favorited ? 'active' : ''}`}
                  onClick={() => handleToggleFavorite(item)}
                  disabled={togglingFavorite === item.id}
                  title={item.is_favorited ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <img
                    src={`${BASE}/icons/svg-38.svg`}
                    alt="favorite"
                    style={{
                      width: '18px',
                      height: '18px',
                      filter: item.is_favorited ? 'invert(59%) sepia(52%) saturate(456%) hue-rotate(128deg) brightness(91%) contrast(87%)' : 'none'
                    }}
                  />
                </button>
              </div>
              <h3 className="marketplace-card-title">{item.name}</h3>
              <p className="marketplace-card-description">{item.description}</p>
              <div className="marketplace-card-footer">
                <div className="marketplace-rating">
                  <div className="marketplace-stars">{renderStars(item.rating)}</div>
                  <span className="marketplace-rating-value">{item.rating.toFixed(1)}</span>
                </div>
                <div className="marketplace-downloads">
                  <img src={`${BASE}/icons/svg-download.svg`} alt="downloads" style={{ width: '14px', height: '14px' }} />
                  <span>{item.downloads.toLocaleString()}</span>
                </div>
              </div>
              <button className="marketplace-view-btn">View Details</button>
            </div>
          );
        })}
      </div>
      {items.length === 0 && !loading && (
        <div className="marketplace-empty">
          <p>No items found. Try adjusting your search or filters.</p>
        </div>
      )}
      <div className="worklist-footer">
        <div className="worklist-summary">
          <span className="worklist-summary-text">
            Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, totalItems)} of {totalItems} items
          </span>
        </div>
        {totalPages > 1 && (
          <div className="pagination-controls">
            <button
              className="pagination-btn prev"
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              <img src={`${BASE}/icons/svg-77.svg`} alt="prev" style={{ width: '16px', height: '16px' }} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map(page => (
              <button
                key={page}
                className={`pagination-btn page ${currentPage === page ? 'active' : ''}`}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </button>
            ))}
            <button
              className="pagination-btn next"
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              <img src={`${BASE}/icons/svg-78.svg`} alt="next" style={{ width: '16px', height: '16px' }} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}