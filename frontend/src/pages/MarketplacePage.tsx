import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_marketplace_items } from '../api-client';
import type { MarketplaceItemResponse, PaginationMeta } from '../types';
import { MARKETPLACE_CATEGORY_OPTIONS } from '../types';

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<MarketplaceItemResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const fetchItems = async (search?: string, category?: string | null, page?: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await get_marketplace_items({
        search: search || undefined,
        category: category || undefined,
        page: page || 1,
        page_size: 12
      });
      setItems(response.items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchItems(searchTerm, selectedCategory, currentPage);
  }, []);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    if (searchDebounce) {
      clearTimeout(searchDebounce);
    }
    const timeout = setTimeout(() => {
      setCurrentPage(1);
      fetchItems(value, selectedCategory, 1);
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleCategoryChange = (category: string | null) => {
    setSelectedCategory(category);
    setCurrentPage(1);
    fetchItems(searchTerm, category, 1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchItems(searchTerm, selectedCategory, page);
  };

  const handleItemClick = (id: string) => {
    navigate(`/marketplace/${id}`);
  };

  return (
    <Layout>
      <div className="dashboard-background">
        <div className="bg-ellipse bg-ellipse-1"></div>
        <div className="bg-ellipse bg-ellipse-2"></div>
        <div className="bg-ellipse bg-ellipse-3"></div>
        <div className="bg-ellipse bg-ellipse-4"></div>
        <div className="bg-ellipse bg-ellipse-5"></div>
        <div className="bg-ellipse bg-ellipse-6"></div>
      </div>

      <div style={{ position: 'relative', padding: 'var(--space-6)', minHeight: 'calc(100vh - var(--topbar-height))' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{
            fontFamily: 'var(--font-inter)',
            fontSize: '32px',
            fontWeight: 200,
            letterSpacing: '-1.5px',
            background: 'linear-gradient(90deg, #46AFB8 0%, #D9A439 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            marginBottom: 'var(--space-2)'
          }}>Marketplace</h1>
          <p style={{
            fontFamily: 'var(--font-graphik)',
            fontSize: '14px',
            color: 'var(--color-secondary)',
            letterSpacing: '-0.28px'
          }}>Discover AI starters, templates, tools, and integrations</p>
        </div>

        <div className="filter-bar" style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-6)',
          flexWrap: 'wrap'
        }}>
          <div style={{
            position: 'relative',
            flex: '0 0 280px'
          }}>
            <img
              src={`${BASE}/icons/search-lg.svg`}
              alt="search"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '18px',
                height: '18px',
                opacity: 0.5
              }}
            />
            <input
              type="text"
              placeholder="Search marketplace..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              style={{
                width: '100%',
                height: '40px',
                padding: '0 var(--space-3) 0 40px',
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

          <div className="category-tabs" style={{
            display: 'flex',
            gap: 'var(--space-2)',
            flexWrap: 'wrap'
          }}>
            <button
              onClick={() => handleCategoryChange(null)}
              style={{
                padding: '8px 16px',
                borderRadius: '20px',
                border: selectedCategory === null ? 'none' : '1px solid var(--color-success)',
                background: selectedCategory === null ? 'var(--gradient-accent)' : 'var(--color-primary)',
                color: selectedCategory === null ? 'var(--color-primary)' : 'var(--color-secondary)',
                fontFamily: 'var(--font-graphik)',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              All
            </button>
            {MARKETPLACE_CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '20px',
                  border: selectedCategory === cat ? 'none' : '1px solid var(--color-success)',
                  background: selectedCategory === cat ? 'var(--gradient-accent)' : 'var(--color-primary)',
                  color: selectedCategory === cat ? 'var(--color-primary)' : 'var(--color-secondary)',
                  fontFamily: 'var(--font-graphik)',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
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
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{error}</span>
            <button
              onClick={() => fetchItems(searchTerm, selectedCategory, currentPage)}
              style={{
                padding: '6px 12px',
                background: '#DC2626',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '13px'
              }}
            >
              Retry
            </button>
          </div>
        )}

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-6)' }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '220px',
                borderRadius: '17px',
                background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite'
              }} />
            ))}
          </div>
        )}

        {!isLoading && items.length === 0 && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)'
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              margin: '0 auto var(--space-4)',
              background: 'var(--color-error)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <img src={`${BASE}/icons/grid-01.svg`} alt="empty" style={{ width: '32px', height: '32px', opacity: 0.4 }} />
            </div>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No items found</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-secondary)' }}>
              Try adjusting your search or category filters.
            </p>
          </div>
        )}

        {!isLoading && items.length > 0 && (
          <>
            <div className="items-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 'var(--space-6)'
            }}>
              {items.map((item) => (
                <div
                  key={item.id}
                  className="item-card"
                  onClick={() => handleItemClick(item.id)}
                  style={{
                    background: 'var(--color-primary)',
                    borderRadius: '17px',
                    boxShadow: '0px 4px 27px 0px rgba(159, 190, 193, 0.09)',
                    padding: 'var(--space-6)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    position: 'relative'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = '0px 8px 32px 0px rgba(159, 190, 193, 0.15)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0px 4px 27px 0px rgba(159, 190, 193, 0.09)';
                  }}
                >
                  <div style={{
                    position: 'absolute',
                    inset: '9px',
                    border: '1px solid transparent',
                    borderRadius: '11px',
                    background: 'linear-gradient(var(--color-primary), var(--color-primary)) padding-box, linear-gradient(90deg, #46AFB8 0%, #E5B659 100%) border-box',
                    pointerEvents: 'none'
                  }} />
                  <div style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 'var(--space-4)',
                    marginBottom: 'var(--space-4)',
                    position: 'relative'
                  }}>
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '12px',
                      background: 'var(--gradient-accent)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {item.icon_url ? (
                        <img src={item.icon_url} alt={item.name} style={{ width: '24px', height: '24px' }} />
                      ) : (
                        <img src={`${BASE}/icons/stars-01.svg`} alt={item.name} style={{ width: '24px', height: '24px' }} />
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h3 style={{
                        fontFamily: 'var(--font-graphik)',
                        fontSize: '16px',
                        fontWeight: 500,
                        color: 'var(--color-accent)',
                        letterSpacing: '-0.32px',
                        marginBottom: 'var(--space-1)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>{item.name}</h3>
                      <span style={{
                        fontFamily: 'var(--font-graphik)',
                        fontSize: '12px',
                        fontWeight: 400,
                        color: 'var(--color-bg)',
                        letterSpacing: '-0.24px'
                      }}>{item.category}</span>
                    </div>
                    {item.is_featured && (
                      <div style={{
                        padding: '4px 8px',
                        background: 'var(--color-warning)',
                        borderRadius: '4px',
                        fontFamily: 'var(--font-graphik)',
                        fontSize: '10px',
                        fontWeight: 500,
                        color: 'var(--color-accent)',
                        textTransform: 'uppercase'
                      }}>Featured</div>
                    )}
                  </div>
                  <p style={{
                    fontFamily: 'var(--font-graphik)',
                    fontSize: '14px',
                    fontWeight: 300,
                    color: 'var(--color-secondary)',
                    letterSpacing: '-0.28px',
                    lineHeight: '20px',
                    marginBottom: 'var(--space-4)',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    position: 'relative'
                  }}>{item.short_description || item.description}</p>
                  {item.usage_count !== undefined && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                      position: 'relative'
                    }}>
                      <img src={`${BASE}/icons/layers-three-02.svg`} alt="usage" style={{ width: '14px', height: '14px', opacity: 0.6 }} />
                      <span style={{
                        fontFamily: 'var(--font-graphik)',
                        fontSize: '12px',
                        color: 'var(--color-secondary)'
                      }}>{item.usage_count.toLocaleString()} uses</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="pagination" style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--space-2)',
                marginTop: 'var(--space-8)'
              }}>
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  style={{
                    width: '36px',
                    height: '36px',
                    border: '1px solid var(--color-success)',
                    borderRadius: '8px',
                    background: currentPage === 1 ? 'var(--color-error)' : 'var(--color-primary)',
                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: currentPage === 1 ? 0.5 : 1
                  }}
                >
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="prev" style={{ width: '16px', height: '16px', transform: 'rotate(90deg)' }} />
                </button>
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
                        borderRadius: '8px',
                        background: currentPage === pageNum ? 'var(--gradient-accent)' : 'var(--color-primary)',
                        color: currentPage === pageNum ? 'var(--color-primary)' : 'var(--color-secondary)',
                        cursor: 'pointer',
                        fontFamily: 'var(--font-graphik)',
                        fontSize: '14px',
                        fontWeight: currentPage === pageNum ? 500 : 400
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
                    width: '36px',
                    height: '36px',
                    border: '1px solid var(--color-success)',
                    borderRadius: '8px',
                    background: currentPage === totalPages ? 'var(--color-error)' : 'var(--color-primary)',
                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: currentPage === totalPages ? 0.5 : 1
                  }}
                >
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="next" style={{ width: '16px', height: '16px', transform: 'rotate(-90deg)' }} />
                </button>
              </div>
            )}
          </>
        )}

        <div className="footer-copyright" style={{
          position: 'absolute',
          bottom: 'var(--space-4)',
          right: 'var(--space-6)',
          fontFamily: 'var(--font-inter)',
          fontSize: '10px',
          fontWeight: 400,
          letterSpacing: '-0.1px',
          color: 'var(--color-secondary)'
        }}>
          © 2025 Reinvention.AI
        </div>
      </div>
    </Layout>
  );
}