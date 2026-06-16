import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { MarketplaceItemResponse, MarketplaceCategory } from '../types';
import { MARKETPLACE_CATEGORY_OPTIONS } from '../types';
import { get_marketplace_items, BASE } from '../api-client';
import Layout from '../components/Layout';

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

  const fetchItems = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page: currentPage,
        page_size: 12,
        sort_by: sortBy,
        order: 'desc'
      };
      if (search) params.search = search;
      if (category) params.category = category;
      const response = await get_marketplace_items(params as never);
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
  }, [search, category, sortBy, currentPage]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleCategoryChange = (cat: string | null) => {
    setCategory(cat);
    setCurrentPage(1);
  };

  const handleSortChange = (sort: string) => {
    setSortBy(sort);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const getCategoryIcon = (cat: MarketplaceCategory): string => {
    switch (cat) {
      case 'template': return `${BASE}/icons/template.svg`;
      case 'accelerator': return `${BASE}/icons/accelerator.svg`;
      case 'journey': return `${BASE}/icons/journey.svg`;
      case 'integration': return `${BASE}/icons/integration.svg`;
      default: return `${BASE}/icons/template.svg`;
    }
  };

  return (
    <Layout>
      <div className="sidebar">
        <div className="sidebar-content">
          <div className="sidebar-nav-icons">
            <button className="ai-starter-btn">
              <img src={`${BASE}/icons/ai-star.svg`} alt="AI" />
            </button>
            <div className="nav-menus">
              <img src={`${BASE}/icons/dashboard.svg`} alt="Dashboard" onClick={() => navigate('/')} />
              <img src={`${BASE}/icons/worklist.svg`} alt="Worklist" onClick={() => navigate('/worklist')} />
              <img src={`${BASE}/icons/marketplace.svg`} alt="Marketplace" style={{ opacity: 1 }} />
              <img src={`${BASE}/icons/favorites.svg`} alt="Favorites" onClick={() => navigate('/favorites')} />
            </div>
          </div>
          <div className="sidebar-labels">
            <span className="sidebar-label inactive label-ai-starters">AI Starters</span>
            <span className="sidebar-label inactive label-dashboard" onClick={() => navigate('/')}>Dashboard</span>
            <span className="sidebar-label inactive label-worklist" onClick={() => navigate('/worklist')}>Worklist</span>
            <span className="sidebar-label active label-marketplace">Marketplace</span>
            <span className="sidebar-label inactive label-favorites" onClick={() => navigate('/favorites')}>Favorites</span>
          </div>
          <div className="sidebar-section">
            <div className="section-header">
              <span className="section-title">Recent</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" />
            </div>
          </div>
          <div className="archives-section">
            <div className="archives-header">
              <span>Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" />
            </div>
          </div>
          <div className="sidebar-user">
            <div className="user-avatar">
              <div className="user-status"></div>
            </div>
            <div className="user-info">
              <span className="user-name">John Doe</span>
              <span className="user-role">Administrator</span>
            </div>
          </div>
        </div>
      </div>
      <div className="main-wrapper">
        <div className="topbar">
          <div className="logo-section">
            <div className="logo-icon">
              <img src={`${BASE}/icons/logo.svg`} alt="Logo" style={{ width: 24, height: 24 }} />
            </div>
            <span className="logo-text">
              <span className="logo-text-bold">agentic</span>
              <span className="logo-text-light">worklist</span>
            </span>
          </div>
          <div className="topbar-actions">
            <button className="action-btn">
              <img src={`${BASE}/icons/search.svg`} alt="Search" />
            </button>
            <button className="action-btn">
              <img src={`${BASE}/icons/bell.svg`} alt="Notifications" />
              <div className="notification-dot"></div>
            </button>
            <button className="action-btn">
              <img src={`${BASE}/icons/settings.svg`} alt="Settings" />
            </button>
          </div>
        </div>
        <main className="page-content" style={{ padding: 'var(--space-6)', overflowY: 'auto', height: 'calc(100vh - var(--topbar-height))' }}>
          <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
            <h1 style={{ fontFamily: 'var(--font-inter)', fontSize: '24px', fontWeight: 500, color: 'var(--color-accent)', marginBottom: 'var(--space-2)' }}>Marketplace</h1>
            <p style={{ fontFamily: 'var(--font-graphik)', fontSize: 'var(--font-size-base)', color: 'var(--color-secondary)' }}>Browse templates, accelerators, journeys and integrations</p>
          </div>
          <div className="toolbar" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
            <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: '1', minWidth: '200px', maxWidth: '400px' }}>
                <input
                  type="text"
                  placeholder="Search marketplace..."
                  value={search}
                  onChange={(e) => handleSearch(e.target.value)}
                  style={{
                    width: '100%',
                    height: '40px',
                    padding: '0 var(--space-4) 0 40px',
                    border: '1px solid var(--color-success)',
                    borderRadius: 'var(--radius-md)',
                    fontFamily: 'var(--font-inter)',
                    fontSize: 'var(--font-size-base)',
                    color: 'var(--color-accent)',
                    background: 'var(--color-primary)',
                    outline: 'none'
                  }}
                />
                <img
                  src={`${BASE}/icons/search.svg`}
                  alt="Search"
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '18px', height: '18px', opacity: 0.5 }}
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                style={{
                  height: '40px',
                  padding: '0 var(--space-4)',
                  border: '1px solid var(--color-success)',
                  borderRadius: 'var(--radius-md)',
                  fontFamily: 'var(--font-inter)',
                  fontSize: 'var(--font-size-base)',
                  color: 'var(--color-accent)',
                  background: 'var(--color-primary)',
                  cursor: 'pointer',
                  outline: 'none',
                  minWidth: '150px'
                }}
              >
                <option value="popularity">Sort by Popularity</option>
                <option value="name">Sort by Name</option>
                <option value="created_at">Sort by Date</option>
              </select>
            </div>
            <div className="category-tabs" style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              <button
                onClick={() => handleCategoryChange(null)}
                style={{
                  padding: 'var(--space-2) var(--space-4)',
                  border: 'none',
                  borderRadius: 'var(--radius-full)',
                  fontFamily: 'var(--font-graphik)',
                  fontSize: 'var(--font-size-base)',
                  fontWeight: category === null ? 500 : 400,
                  color: category === null ? 'var(--color-primary)' : 'var(--color-accent)',
                  background: category === null ? 'var(--color-bg)' : 'var(--color-error)',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                All
              </button>
              {MARKETPLACE_CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat}
                  onClick={() => handleCategoryChange(cat)}
                  style={{
                    padding: 'var(--space-2) var(--space-4)',
                    border: 'none',
                    borderRadius: 'var(--radius-full)',
                    fontFamily: 'var(--font-graphik)',
                    fontSize: 'var(--font-size-base)',
                    fontWeight: category === cat ? 500 : 400,
                    color: category === cat ? 'var(--color-primary)' : 'var(--color-accent)',
                    background: category === cat ? 'var(--color-bg)' : 'var(--color-error)',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    textTransform: 'capitalize'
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
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span>{error}</span>
              <button onClick={fetchItems} style={{ background: 'var(--color-bg)', color: 'var(--color-primary)', border: 'none', padding: 'var(--space-2) var(--space-4)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>Retry</button>
            </div>
          )}
          {isLoading && (
            <div className="skeleton-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton-row" style={{
                  height: '200px',
                  borderRadius: 'var(--radius-lg)',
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
              color: 'var(--color-secondary)'
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500 }}>No marketplace items found</p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                Try adjusting your filters or search terms.
              </p>
            </div>
          )}
          {!isLoading && items.length > 0 && (
            <>
              <div className="items-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="item-card"
                    onClick={() => navigate(`/marketplace/${item.id}`)}
                    style={{
                      background: 'var(--color-primary)',
                      borderRadius: 'var(--radius-lg)',
                      boxShadow: '0px 4px 27px 0px var(--color-shadow)',
                      padding: 'var(--space-4)',
                      cursor: 'pointer',
                      transition: 'transform 0.2s, box-shadow 0.2s',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--space-3)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0px 8px 32px 0px rgba(0,0,0,0.12)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0px 4px 27px 0px var(--color-shadow)';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
                      <div style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--color-error)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <img
                          src={item.icon_url || getCategoryIcon(item.category)}
                          alt={item.category}
                          style={{ width: '24px', height: '24px' }}
                          onError={(e) => { (e.target as HTMLImageElement).src = getCategoryIcon(item.category); }}
                        />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3 style={{
                          fontFamily: 'var(--font-graphik)',
                          fontSize: 'var(--font-size-md)',
                          fontWeight: 500,
                          color: 'var(--color-accent)',
                          marginBottom: 'var(--space-1)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>{item.name}</h3>
                        <span style={{
                          fontFamily: 'var(--font-graphik)',
                          fontSize: 'var(--font-size-sm)',
                          color: 'var(--color-bg)',
                          textTransform: 'capitalize',
                          background: 'rgba(70, 175, 184, 0.1)',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-sm)'
                        }}>{item.category}</span>
                      </div>
                    </div>
                    <p style={{
                      fontFamily: 'var(--font-inter)',
                      fontSize: 'var(--font-size-base)',
                      color: 'var(--color-secondary)',
                      lineHeight: '1.5',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      flex: 1
                    }}>{item.short_description || item.description}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                      <div style={{ display: 'flex', gap: 'var(--space-1)', flexWrap: 'wrap', flex: 1, overflow: 'hidden' }}>
                        {item.tags?.slice(0, 3).map((tag) => (
                          <span key={tag} style={{
                            fontFamily: 'var(--font-graphik)',
                            fontSize: 'var(--font-size-xs)',
                            color: 'var(--color-secondary)',
                            background: 'var(--color-success)',
                            padding: '2px 6px',
                            borderRadius: 'var(--radius-sm)'
                          }}>{tag}</span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', flexShrink: 0 }}>
                        <img src={`${BASE}/icons/star.svg`} alt="popularity" style={{ width: '14px', height: '14px' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        <span style={{
                          fontFamily: 'var(--font-graphik)',
                          fontSize: 'var(--font-size-sm)',
                          color: 'var(--color-secondary)'
                        }}>{item.popularity}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {totalPages > 1 && (
                <div className="pagination-bar" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    style={{
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-success)',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--color-primary)',
                      color: currentPage === 1 ? 'var(--color-gray)' : 'var(--color-accent)',
                      cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                      fontFamily: 'var(--font-graphik)',
                      fontSize: 'var(--font-size-base)'
                    }}
                  >
                    Previous
                  </button>
                  <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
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
                            border: 'none',
                            borderRadius: 'var(--radius-md)',
                            background: currentPage === pageNum ? 'var(--color-bg)' : 'transparent',
                            color: currentPage === pageNum ? 'var(--color-primary)' : 'var(--color-accent)',
                            cursor: 'pointer',
                            fontFamily: 'var(--font-graphik)',
                            fontSize: 'var(--font-size-base)',
                            fontWeight: currentPage === pageNum ? 500 : 400
                          }}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    style={{
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-success)',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--color-primary)',
                      color: currentPage === totalPages ? 'var(--color-gray)' : 'var(--color-accent)',
                      cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                      fontFamily: 'var(--font-graphik)',
                      fontSize: 'var(--font-size-base)'
                    }}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </Layout>
  );
}