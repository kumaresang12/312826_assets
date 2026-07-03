import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_marketplace_items } from '../api-client';
import type { MarketplaceItemResponse, MarketplaceItemListParams } from '../types';
export default function MarketplacePage() {
  const [items, setItems] = useState<MarketplaceItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [pagination, setPagination] = useState({ page: 1, page_size: 12, total_items: 0, total_pages: 0 });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadItems = useCallback(async (params: MarketplaceItemListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_marketplace_items(params);
      setItems(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadItems({ page: 1, page_size: 12 });
  }, [loadItems]);
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadItems({
        search: searchTerm || undefined,
        category: selectedCategory as MarketplaceItemListParams['category'] || undefined,
        page: 1,
        page_size: pagination.page_size
      });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [searchTerm, selectedCategory]);
  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
  };
  const handlePageChange = (page: number) => {
    loadItems({
      search: searchTerm || undefined,
      category: selectedCategory as MarketplaceItemListParams['category'] || undefined,
      page,
      page_size: pagination.page_size
    });
  };
  const categories = ['Templates', 'Accelerators', 'Tools', 'Frameworks'];
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <p className="page-subtitle">Discover templates, accelerators, and tools</p>
      </div>
      <div className="marketplace-controls">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search marketplace..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="marketplace-categories">
          <button
            className={`category-btn ${selectedCategory === '' ? 'active' : ''}`}
            onClick={() => handleCategoryChange('')}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              className={`category-btn ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => handleCategoryChange(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <div className="marketplace-grid">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="marketplace-card">
              <div className="loading-skeleton" style={{ height: 120, marginBottom: 12 }} />
              <div className="loading-skeleton" style={{ height: 20, width: '70%', marginBottom: 8 }} />
              <div className="loading-skeleton" style={{ height: 16, width: '90%', marginBottom: 12 }} />
              <div className="loading-skeleton" style={{ height: 14, width: '50%' }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="error-state">Error loading marketplace: {error}</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-text">No items found</span>
        </div>
      ) : (
        <>
          <div className="marketplace-grid">
            {items.map((item) => (
              <div key={item.id} className="marketplace-card">
                <div className="marketplace-card-icon">
                  {item.icon_url ? (
                    <img src={item.icon_url} alt={item.name} />
                  ) : (
                    <div className="marketplace-card-icon-placeholder">
                      <img src={`${BASE}/icons/svg-26.svg`} alt="item" />
                    </div>
                  )}
                </div>
                <div className="marketplace-card-content">
                  <span className="marketplace-card-category">{item.category}</span>
                  <h3 className="marketplace-card-title">{item.name}</h3>
                  <p className="marketplace-card-description">{item.short_description || item.description}</p>
                  <div className="marketplace-card-meta">
                    {item.rating !== undefined && (
                      <span className="marketplace-card-rating">
                        <img src={`${BASE}/icons/svg-star.svg`} alt="rating" className="rating-icon" />
                        {item.rating.toFixed(1)}
                      </span>
                    )}
                    {item.download_count !== undefined && (
                      <span className="marketplace-card-downloads">
                        <img src={`${BASE}/icons/svg-download.svg`} alt="downloads" className="download-icon" />
                        {item.download_count.toLocaleString()}
                      </span>
                    )}
                  </div>
                  {item.tags && item.tags.length > 0 && (
                    <div className="marketplace-card-tags">
                      {item.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="marketplace-tag">{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="pagination-text">
                Showing {(pagination.page - 1) * pagination.page_size + 1}–
                {Math.min(pagination.page * pagination.page_size, pagination.total_items)} of {pagination.total_items} items
              </span>
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                <img src={`${BASE}/icons/svg-19.svg`} alt="prev" />
              </button>
              {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  className={`pagination-btn page ${pagination.page === page ? 'active' : ''}`}
                  onClick={() => handlePageChange(page)}
                >
                  {page}
                </button>
              ))}
              <button
                className="pagination-btn"
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.total_pages}
              >
                <img src={`${BASE}/icons/svg-20.svg`} alt="next" />
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}