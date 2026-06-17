import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_marketplace_items } from '../api-client';
import type { MarketplaceItemResponse, MarketplaceListParams } from '../types';
import { MARKETPLACE_CATEGORY_OPTIONS } from '../types';

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<MarketplaceItemResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const fetchItems = async (params: MarketplaceListParams = {}) => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await get_marketplace_items(params);
      setItems(response.items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const params: MarketplaceListParams = {
      page: currentPage,
      page_size: 12
    };
    if (search) params.search = search;
    if (category) params.category = category as MarketplaceListParams['category'];
    fetchItems(params);
  }, [currentPage, category]);

  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setCurrentPage(1);
      const params: MarketplaceListParams = {
        page: 1,
        page_size: 12,
        search: value
      };
      if (category) params.category = category as MarketplaceListParams['category'];
      fetchItems(params);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCategoryChange = (cat: string | null) => {
    setCategory(cat);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleRetry = () => {
    const params: MarketplaceListParams = {
      page: currentPage,
      page_size: 12
    };
    if (search) params.search = search;
    if (category) params.category = category as MarketplaceListParams['category'];
    fetchItems(params);
  };

  return (
    <Layout>
      <div className="marketplace-content">
        <div className="page-header">
          <h1 className="page-title">Marketplace</h1>
          <p className="page-subtitle">Discover AI starters, templates, integrations, and tools</p>
        </div>
        <div className="toolbar">
          <div className="search-container">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" className="search-icon" />
            <input
              type="text"
              placeholder="Search marketplace..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="search-input"
            />
          </div>
          <div className="category-tabs">
            <button
              className={`category-tab ${category === null ? 'active' : ''}`}
              onClick={() => handleCategoryChange(null)}
            >
              All
            </button>
            {MARKETPLACE_CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat}
                className={`category-tab ${category === cat ? 'active' : ''}`}
                onClick={() => handleCategoryChange(cat)}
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
            <button onClick={handleRetry} style={{
              background: '#DC2626',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              padding: 'var(--space-1) var(--space-3)',
              cursor: 'pointer',
              fontSize: '14px'
            }}>Retry</button>
          </div>
        )}
        {isLoading ? (
          <div className="items-grid">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="item-card skeleton" style={{
                height: '200px',
                borderRadius: '12px',
                background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite'
              }} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-secondary)'
          }}>
            <img src={`${BASE}/icons/grid-01.svg`} alt="No items" style={{ width: 48, height: 48, opacity: 0.5, marginBottom: 'var(--space-4)' }} />
            <p style={{ fontSize: '1rem', fontWeight: 500 }}>No items found</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
              Try adjusting your search or category filters.
            </p>
          </div>
        ) : (
          <>
            <div className="items-grid">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="item-card"
                  onClick={() => navigate(`/marketplace/${item.id}`)}
                >
                  <div className="item-card-header">
                    <div className="item-icon-container">
                      {item.icon_url ? (
                        <img src={item.icon_url} alt={item.name} className="item-icon" />
                      ) : (
                        <img src={`${BASE}/icons/stars-01.svg`} alt={item.name} className="item-icon default" />
                      )}
                    </div>
                    <span className="item-category">{item.category}</span>
                  </div>
                  <h3 className="item-name">{item.name}</h3>
                  <p className="item-description">{item.description}</p>
                  {item.popularity_score !== undefined && (
                    <div className="item-popularity">
                      <img src={`${BASE}/icons/heart.svg`} alt="Popularity" className="popularity-icon" />
                      <span>{item.popularity_score}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {totalPages > 1 && (
              <div className="pagination-bar">
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <img src={`${BASE}/icons/chevron-left.svg`} alt="Previous" />
                </button>
                <div className="pagination-pages">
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
                        className={`pagination-page ${currentPage === pageNum ? 'active' : ''}`}
                        onClick={() => handlePageChange(pageNum)}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  <img src={`${BASE}/icons/chevron-right.svg`} alt="Next" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <style>{`
        .marketplace-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
          max-width: 1200px;
          margin: 0 auto;
          padding: var(--space-4);
        }
        .page-header {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .page-title {
          font-family: var(--font-inter);
          font-size: 32px;
          font-weight: 500;
          letter-spacing: -1px;
          color: var(--color-accent);
          margin: 0;
        }
        .page-subtitle {
          font-family: var(--font-graphik);
          font-size: 14px;
          font-weight: 400;
          color: var(--color-secondary);
          margin: 0;
        }
        .toolbar {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .search-container {
          position: relative;
          max-width: 400px;
        }
        .search-icon {
          position: absolute;
          left: var(--space-3);
          top: 50%;
          transform: translateY(-50%);
          width: 20px;
          height: 20px;
          opacity: 0.5;
        }
        .search-input {
          width: 100%;
          height: 44px;
          padding: var(--space-2) var(--space-4) var(--space-2) 44px;
          border: 1px solid var(--color-success);
          border-radius: 10px;
          font-family: var(--font-inter);
          font-size: 14px;
          color: var(--color-accent);
          background: var(--color-primary);
          outline: none;
          transition: border-color 0.2s ease;
        }
        .search-input:focus {
          border-color: var(--color-bg);
        }
        .search-input::placeholder {
          color: var(--color-secondary);
          opacity: 0.7;
        }
        .category-tabs {
          display: flex;
          gap: var(--space-2);
          flex-wrap: wrap;
        }
        .category-tab {
          padding: var(--space-2) var(--space-4);
          border: 1px solid var(--color-success);
          border-radius: 20px;
          background: var(--color-primary);
          font-family: var(--font-graphik);
          font-size: 14px;
          font-weight: 400;
          color: var(--color-secondary);
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .category-tab:hover {
          background: rgba(70, 175, 184, 0.1);
        }
        .category-tab.active {
          background: linear-gradient(70deg, #46AFB8, #D9A439);
          color: var(--color-primary);
          border-color: transparent;
        }
        .items-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: var(--space-6);
        }
        .item-card {
          background: var(--color-primary);
          border-radius: 16px;
          padding: var(--space-6);
          box-shadow: 0px 4px 20px 0px rgba(159, 190, 193, 0.12);
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
          position: relative;
          border: 1px solid transparent;
        }
        .item-card:hover {
          transform: translateY(-4px);
          box-shadow: 0px 8px 30px 0px rgba(159, 190, 193, 0.2);
          border-color: var(--color-bg);
        }
        .item-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .item-icon-container {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: linear-gradient(135deg, rgba(70, 175, 184, 0.1), rgba(217, 164, 57, 0.1));
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .item-icon {
          width: 28px;
          height: 28px;
        }
        .item-icon.default {
          opacity: 0.7;
        }
        .item-category {
          font-family: var(--font-graphik);
          font-size: 11px;
          font-weight: 500;
          color: var(--color-bg);
          background: rgba(70, 175, 184, 0.1);
          padding: var(--space-1) var(--space-2);
          border-radius: 4px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .item-name {
          font-family: var(--font-graphik);
          font-size: 16px;
          font-weight: 500;
          color: var(--color-accent);
          margin: 0;
          line-height: 1.3;
        }
        .item-description {
          font-family: var(--font-graphik);
          font-size: 13px;
          font-weight: 400;
          color: var(--color-secondary);
          margin: 0;
          line-height: 1.5;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
          flex: 1;
        }
        .item-popularity {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          margin-top: auto;
          padding-top: var(--space-3);
          border-top: 1px solid var(--color-success);
        }
        .popularity-icon {
          width: 14px;
          height: 14px;
          opacity: 0.6;
        }
        .item-popularity span {
          font-family: var(--font-graphik);
          font-size: 12px;
          color: var(--color-secondary);
        }
        .pagination-bar {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: var(--space-2);
          margin-top: var(--space-6);
        }
        .pagination-btn {
          width: 36px;
          height: 36px;
          border: 1px solid var(--color-success);
          border-radius: 8px;
          background: var(--color-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .pagination-btn:hover:not(:disabled) {
          background: rgba(70, 175, 184, 0.1);
        }
        .pagination-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }
        .pagination-btn img {
          width: 18px;
          height: 18px;
        }
        .pagination-pages {
          display: flex;
          gap: var(--space-1);
        }
        .pagination-page {
          min-width: 36px;
          height: 36px;
          border: none;
          border-radius: 8px;
          background: transparent;
          font-family: var(--font-graphik);
          font-size: 14px;
          font-weight: 400;
          color: var(--color-secondary);
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .pagination-page:hover {
          background: rgba(70, 175, 184, 0.1);
        }
        .pagination-page.active {
          background: var(--color-bg);
          color: var(--color-primary);
          font-weight: 500;
        }
        @keyframes skeleton-pulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        @media (max-width: 768px) {
          .marketplace-content {
            padding: var(--space-3);
          }
          .page-title {
            font-size: 24px;
          }
          .category-tabs {
            overflow-x: auto;
            flex-wrap: nowrap;
            padding-bottom: var(--space-2);
          }
          .category-tab {
            white-space: nowrap;
            flex-shrink: 0;
          }
          .items-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </Layout>
  );
}