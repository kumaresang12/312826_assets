import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_marketplace_items } from '../api-client';
import type { MarketplaceItemResponse, MarketplaceItemListParams } from '../types';

const CATEGORIES = ['Templates', 'Accelerators', 'Tools', 'Frameworks'] as const;
type CategoryType = typeof CATEGORIES[number];

export default function MarketplacePage() {
  const [items, setItems] = useState<MarketplaceItemResponse[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 12, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | ''>('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadItems = useCallback(async (params: MarketplaceItemListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_marketplace_items({
        search: params.search || undefined,
        category: params.category,
        page: params.page || pagination.page,
        page_size: params.page_size || pagination.page_size,
      });
      setItems(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.page_size]);

  useEffect(() => {
    loadItems({});
  }, []);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadItems({ search: value, category: selectedCategory || undefined, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCategoryChange = (category: CategoryType | '') => {
    setSelectedCategory(category);
    loadItems({ search, category: category || undefined, page: 1 });
  };

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    loadItems({ search, category: selectedCategory || undefined, page: newPage });
  };

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<span key={i} className="star filled">★</span>);
      } else if (i === fullStars && hasHalfStar) {
        stars.push(<span key={i} className="star half">★</span>);
      } else {
        stars.push(<span key={i} className="star empty">★</span>);
      }
    }
    return stars;
  };

  const formatDownloads = (count: number) => {
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}k`;
    }
    return count.toString();
  };

  return (
    <div className="page-content marketplace-page">
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <p className="page-subtitle">Browse templates, accelerators, and tools</p>
      </div>
      <div className="marketplace-toolbar">
        <div className="search-input-wrapper marketplace-search">
          <img src={`${BASE}/icons/svg-48.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search marketplace..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="category-tabs">
          <button
            className={`category-tab ${selectedCategory === '' ? 'active' : ''}`}
            onClick={() => handleCategoryChange('')}
            type="button"
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`category-tab ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => handleCategoryChange(cat)}
              type="button"
            >
              {cat}
            </button>
          ))}
        </div>
      </div>
      {loading && <div className="loading-state">Loading items...</div>}
      {error && <div className="error-state">{error}</div>}
      {!loading && !error && items.length === 0 && (
        <div className="empty-state">
          <p>No marketplace items found.</p>
        </div>
      )}
      {!loading && !error && items.length > 0 && (
        <>
          <div className="marketplace-grid">
            {items.map((item) => (
              <div key={item.id} className="marketplace-card">
                <div className="card-icon-wrapper">
                  {item.icon_url ? (
                    <img src={item.icon_url} alt="" className="card-icon" />
                  ) : (
                    <div className="card-icon-placeholder">
                      <img src={`${BASE}/icons/svg-26.svg`} alt="" />
                    </div>
                  )}
                </div>
                <div className="card-content">
                  <div className="card-category">{item.category}</div>
                  <h3 className="card-title">{item.name}</h3>
                  <p className="card-description">{item.short_description || item.description}</p>
                  {item.tags && item.tags.length > 0 && (
                    <div className="card-tags">
                      {item.tags.slice(0, 3).map((tag, idx) => (
                        <span key={idx} className="card-tag">{tag}</span>
                      ))}
                    </div>
                  )}
                  <div className="card-footer">
                    <div className="card-rating">
                      {renderStars(item.rating || 0)}
                      <span className="rating-value">{(item.rating || 0).toFixed(1)}</span>
                    </div>
                    <div className="card-downloads">
                      <img src={`${BASE}/icons/svg-27.svg`} alt="" className="download-icon" />
                      <span>{formatDownloads(item.download_count || 0)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {pagination.total_pages > 1 && (
            <div className="pagination-container">
              <div className="pagination-info">
                <span className="showing-text">
                  Showing {((pagination.page - 1) * pagination.page_size) + 1}–
                  {Math.min(pagination.page * pagination.page_size, pagination.total_items)} of {pagination.total_items} items
                </span>
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  disabled={pagination.page <= 1}
                  onClick={() => handlePageChange(pagination.page - 1)}
                  type="button"
                >
                  <img src={`${BASE}/icons/svg-67.svg`} alt="Previous" />
                </button>
                {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    className={`pagination-btn ${pagination.page === pageNum ? 'active' : ''}`}
                    onClick={() => handlePageChange(pageNum)}
                    type="button"
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  className="pagination-btn"
                  disabled={pagination.page >= pagination.total_pages}
                  onClick={() => handlePageChange(pagination.page + 1)}
                  type="button"
                >
                  <img src={`${BASE}/icons/svg-68.svg`} alt="Next" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}