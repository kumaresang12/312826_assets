import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE } from '../api-client';
import type { MarketplaceItemResponse, MarketplaceListParams, PaginationMeta } from '../types';
import { MARKETPLACE_CATEGORY_OPTIONS } from '../types';

const SORT_OPTIONS = ['popularity', 'name', 'created_at'] as const;

async function get_marketplace_items(params: MarketplaceListParams = {}): Promise<{ items: MarketplaceItemResponse[]; pagination: PaginationMeta }> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/marketplace/items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function add_favorite(data: { item_type: string; item_id: string }): Promise<{ id: string }> {
  const res = await fetch(`${BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorites/${favorite_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<MarketplaceItemResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');
  const [category, setCategory] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('popularity');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [toast, setToast] = useState<string | null>(null);
  const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const fetchItems = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: MarketplaceListParams = {
        page: currentPage,
        page_size: 12,
        sort_by: sortBy,
        order: 'desc'
      };
      if (search) params.search = search;
      if (category) params.category = category;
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
    fetchItems();
  }, [currentPage, category, sortBy]);

  useEffect(() => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timer = setTimeout(() => {
      setCurrentPage(1);
      fetchItems();
    }, 300);
    setSearchDebounce(timer);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSearch = (value: string) => {
    setSearch(value);
  };

  const handleCategoryChange = (value: string) => {
    setCategory(value || null);
    setCurrentPage(1);
  };

  const handleSortChange = (value: string) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  const handleFavoriteToggle = async (item: MarketplaceItemResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteLoading(item.id);
    try {
      if (item.is_favorited) {
        await remove_favorite(item.id);
        setToast('Removed from favorites');
      } else {
        await add_favorite({ item_type: 'marketplace_item', item_id: item.id });
        setToast('Added to favorites');
      }
      setItems(prev => prev.map(i => 
        i.id === item.id ? { ...i, is_favorited: !i.is_favorited } : i
      ));
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setFavoriteLoading(null);
    }
  };

  const handleItemClick = (itemId: string) => {
    navigate(`/marketplace/${itemId}`);
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{
            fontFamily: 'var(--font-inter)',
            fontSize: '28px',
            fontWeight: 500,
            letterSpacing: '-0.56px',
            color: 'var(--color-accent)'
          }}>Marketplace</h1>
          <p style={{
            fontFamily: 'var(--font-graphik)',
            fontSize: '14px',
            color: 'var(--color-secondary)',
            marginTop: 'var(--space-2)'
          }}>Discover AI starters, templates, tools, and integrations</p>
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
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{error}</span>
            <button
              onClick={fetchItems}
              style={{
                background: '#DC2626',
                color: 'white',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >Retry</button>
          </div>
        )}

        <div className="filter-bar" style={{
          display: 'flex',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-6)',
          flexWrap: 'wrap',
          alignItems: 'center'
        }}>
          <div style={{ flex: '1', minWidth: '200px', maxWidth: '320px' }}>
            <input
              type="text"
              placeholder="Search marketplace..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              style={{
                width: '100%',
                padding: 'var(--space-3) var(--space-4)',
                border: '1px solid var(--color-success)',
                borderRadius: '8px',
                fontFamily: 'var(--font-inter)',
                fontSize: '14px',
                color: 'var(--color-accent)',
                background: 'var(--color-primary)',
                outline: 'none'
              }}
            />
          </div>
          <div>
            <select
              value={category || ''}
              onChange={(e) => handleCategoryChange(e.target.value)}
              style={{
                padding: 'var(--space-3) var(--space-4)',
                border: '1px solid var(--color-success)',
                borderRadius: '8px',
                fontFamily: 'var(--font-inter)',
                fontSize: '14px',
                color: 'var(--color-accent)',
                background: 'var(--color-primary)',
                cursor: 'pointer',
                minWidth: '160px'
              }}
            >
              <option value="">All Categories</option>
              {MARKETPLACE_CATEGORY_OPTIONS.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div>
            <select
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              style={{
                padding: 'var(--space-3) var(--space-4)',
                border: '1px solid var(--color-success)',
                borderRadius: '8px',
                fontFamily: 'var(--font-inter)',
                fontSize: '14px',
                color: 'var(--color-accent)',
                background: 'var(--color-primary)',
                cursor: 'pointer',
                minWidth: '140px'
              }}
            >
              {SORT_OPTIONS.map(opt => (
                <option key={opt} value={opt}>
                  {opt === 'popularity' ? 'Most Popular' : opt === 'name' ? 'Name' : 'Newest'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 'var(--space-6)'
            }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton-row" style={{
                  height: '200px',
                  borderRadius: '12px',
                  background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite'
                }} />
              ))}
            </div>
          </div>
        )}

        {!isLoading && items.length === 0 && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-secondary)'
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500 }}>No items found</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
              Try adjusting your filters or search term.
            </p>
          </div>
        )}

        {!isLoading && items.length > 0 && (
          <div className="items-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 'var(--space-6)'
          }}>
            {items.map(item => (
              <div
                key={item.id}
                className="item-card"
                onClick={() => handleItemClick(item.id)}
                style={{
                  background: 'var(--color-primary)',
                  borderRadius: '12px',
                  border: '1px solid var(--color-success)',
                  padding: 'var(--space-5)',
                  cursor: 'pointer',
                  transition: 'box-shadow 0.2s, transform 0.2s',
                  position: 'relative'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0px 4px 20px 0px var(--color-card-shadow)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 'var(--space-3)'
                }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: 'var(--gradient-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--color-primary)',
                    fontWeight: 500,
                    fontSize: '18px'
                  }}>
                    {item.name.charAt(0).toUpperCase()}
                  </div>
                  <button
                    onClick={(e) => handleFavoriteToggle(item, e)}
                    disabled={favoriteLoading === item.id}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 'var(--space-1)',
                      fontSize: '20px',
                      color: item.is_favorited ? '#DC2626' : 'var(--color-secondary)',
                      opacity: favoriteLoading === item.id ? 0.5 : 1
                    }}
                    aria-label={item.is_favorited ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    {item.is_favorited ? '♥' : '♡'}
                  </button>
                </div>
                <h3 style={{
                  fontFamily: 'var(--font-graphik)',
                  fontSize: '16px',
                  fontWeight: 500,
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-2)',
                  letterSpacing: '-0.32px'
                }}>{item.name}</h3>
                <p style={{
                  fontFamily: 'var(--font-graphik)',
                  fontSize: '13px',
                  color: 'var(--color-secondary)',
                  lineHeight: '1.5',
                  marginBottom: 'var(--space-4)',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden'
                }}>{item.description}</p>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{
                    padding: 'var(--space-1) var(--space-3)',
                    background: 'var(--color-error)',
                    borderRadius: '6px',
                    fontFamily: 'var(--font-inter)',
                    fontSize: '12px',
                    color: 'var(--color-secondary)'
                  }}>{item.category}</span>
                  <span style={{
                    fontFamily: 'var(--font-inter)',
                    fontSize: '12px',
                    color: 'var(--color-secondary)'
                  }}>★ {item.popularity}</span>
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
            marginTop: 'var(--space-8)'
          }}>
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                border: '1px solid var(--color-success)',
                borderRadius: '6px',
                background: 'var(--color-primary)',
                color: 'var(--color-accent)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.5 : 1,
                fontFamily: 'var(--font-inter)',
                fontSize: '14px'
              }}
            >Previous</button>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-1)'
            }}>
              {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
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
                      border: currentPage === pageNum ? 'none' : '1px solid var(--color-success)',
                      borderRadius: '6px',
                      background: currentPage === pageNum ? 'var(--color-bg)' : 'var(--color-primary)',
                      color: currentPage === pageNum ? 'var(--color-primary)' : 'var(--color-accent)',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-inter)',
                      fontSize: '14px',
                      fontWeight: currentPage === pageNum ? 500 : 400
                    }}
                  >{pageNum}</button>
                );
              })}
            </div>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                border: '1px solid var(--color-success)',
                borderRadius: '6px',
                background: 'var(--color-primary)',
                color: 'var(--color-accent)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.5 : 1,
                fontFamily: 'var(--font-inter)',
                fontSize: '14px'
              }}
            >Next</button>
          </div>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </Layout>
  );
}