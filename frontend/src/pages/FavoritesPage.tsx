import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_favorites, remove_favorite, BASE } from '../api-client';
import type { FavoriteResponse, FavoriteItemType } from '../types';

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchFavorites = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: { item_type?: string; page?: number; page_size?: number } = {
        page: currentPage,
        page_size: 10
      };
      if (selectedType) {
        params.item_type = selectedType;
      }
      const response = await get_favorites(params);
      setFavorites(response.items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, [selectedType, currentPage]);

  const handleTypeFilter = (type: string | null) => {
    setSelectedType(type);
    setCurrentPage(1);
  };

  const handleRemoveFavorite = async (e: React.MouseEvent, favoriteId: string) => {
    e.stopPropagation();
    setRemovingId(favoriteId);
    try {
      await remove_favorite(favoriteId);
      setFavorites(prev => prev.filter(f => f.id !== favoriteId));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRemovingId(null);
    }
  };

  const handleItemClick = (favorite: FavoriteResponse) => {
    switch (favorite.item_type) {
      case 'project':
        navigate(`/projects`);
        break;
      case 'marketplace_item':
        navigate(`/marketplace`);
        break;
      case 'chat':
        navigate(`/`);
        break;
      default:
        break;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getTypeBadgeColor = (type: FavoriteItemType): string => {
    switch (type) {
      case 'project':
        return '#6366f1';
      case 'marketplace_item':
        return '#8b5cf6';
      case 'chat':
        return '#22c55e';
      default:
        return '#6b7280';
    }
  };

  const getTypeLabel = (type: FavoriteItemType): string => {
    switch (type) {
      case 'project':
        return 'Project';
      case 'marketplace_item':
        return 'Marketplace';
      case 'chat':
        return 'Chat';
      default:
        return type;
    }
  };

  const typeOptions: { value: string | null; label: string }[] = [
    { value: null, label: 'All' },
    { value: 'project', label: 'Projects' },
    { value: 'marketplace_item', label: 'Marketplace' },
    { value: 'chat', label: 'Chats' }
  ];

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{
            fontFamily: 'var(--font-inter)',
            fontSize: '28px',
            fontWeight: 500,
            letterSpacing: '-0.56px',
            color: 'var(--color-accent)',
            marginBottom: 'var(--space-2)'
          }}>Favorites</h1>
          <p style={{
            fontFamily: 'var(--font-graphik)',
            fontSize: '14px',
            color: 'var(--color-secondary)'
          }}>Your saved items in one place</p>
        </div>

        <div className="type-tabs" style={{
          display: 'flex',
          gap: 'var(--space-2)',
          marginBottom: 'var(--space-6)',
          borderBottom: '1px solid var(--color-success)',
          paddingBottom: 'var(--space-3)'
        }}>
          {typeOptions.map(option => (
            <button
              key={option.value ?? 'all'}
              onClick={() => handleTypeFilter(option.value)}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                borderRadius: '8px',
                border: 'none',
                background: selectedType === option.value ? 'var(--gradient-accent)' : 'transparent',
                color: selectedType === option.value ? 'white' : 'var(--color-secondary)',
                fontFamily: 'var(--font-graphik)',
                fontSize: '14px',
                fontWeight: selectedType === option.value ? 500 : 400,
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              {option.label}
            </button>
          ))}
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
            <button
              onClick={() => fetchFavorites()}
              style={{
                background: 'transparent',
                border: '1px solid #DC2626',
                borderRadius: '4px',
                padding: 'var(--space-1) var(--space-2)',
                color: '#DC2626',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              Retry
            </button>
          </div>
        )}

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '72px',
                borderRadius: '12px',
                background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite'
              }} />
            ))}
          </div>
        )}

        {!isLoading && favorites.length === 0 && (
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
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" style={{ width: '32px', height: '32px', opacity: 0.5 }} />
            </div>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No favorites yet</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-secondary)' }}>
              Star items to add them to your favorites for quick access.
            </p>
          </div>
        )}

        {!isLoading && favorites.length > 0 && (
          <div className="favorites-list" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {favorites.map(favorite => (
              <div
                key={favorite.id}
                className="favorite-item"
                onClick={() => handleItemClick(favorite)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-4)',
                  background: 'var(--color-primary)',
                  borderRadius: '12px',
                  border: '1px solid var(--color-success)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: '0px 2px 8px 0px rgba(159, 190, 193, 0.09)'
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--color-bg)';
                  (e.currentTarget as HTMLDivElement).style.boxShadow = '0px 4px 16px 0px rgba(159, 190, 193, 0.15)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--color-success)';
                  (e.currentTarget as HTMLDivElement).style.boxShadow = '0px 2px 8px 0px rgba(159, 190, 193, 0.09)';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flex: 1 }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: 'var(--color-error)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <img
                      src={`${BASE}/icons/${favorite.item_type === 'project' ? 'folder-check' : favorite.item_type === 'marketplace_item' ? 'grid-01' : 'message-circle-01'}.svg`}
                      alt={favorite.item_type}
                      style={{ width: '20px', height: '20px' }}
                    />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontFamily: 'var(--font-graphik)',
                      fontSize: '15px',
                      fontWeight: 500,
                      color: 'var(--color-accent)',
                      marginBottom: '2px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {favorite.item_name}
                    </p>
                    {favorite.item_description && (
                      <p style={{
                        fontFamily: 'var(--font-graphik)',
                        fontSize: '13px',
                        color: 'var(--color-secondary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {favorite.item_description}
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                  <span style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    background: getTypeBadgeColor(favorite.item_type),
                    color: 'white',
                    fontFamily: 'var(--font-graphik)',
                    fontSize: '12px',
                    fontWeight: 500,
                    textTransform: 'capitalize'
                  }}>
                    {getTypeLabel(favorite.item_type)}
                  </span>

                  <span style={{
                    fontFamily: 'var(--font-graphik)',
                    fontSize: '13px',
                    color: 'var(--color-secondary)',
                    minWidth: '100px',
                    textAlign: 'right'
                  }}>
                    {formatDate(favorite.created_at)}
                  </span>

                  <button
                    onClick={(e) => handleRemoveFavorite(e, favorite.id)}
                    disabled={removingId === favorite.id}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-success)',
                      background: 'transparent',
                      cursor: removingId === favorite.id ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: removingId === favorite.id ? 0.5 : 1,
                      transition: 'all 0.2s ease'
                    }}
                    title="Remove from favorites"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="#D9A439" stroke="#D9A439" strokeWidth="2">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && totalPages > 1 && (
          <div className="pagination" style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 'var(--space-2)',
            marginTop: 'var(--space-6)'
          }}>
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: '8px',
                border: '1px solid var(--color-success)',
                background: 'transparent',
                color: currentPage === 1 ? 'var(--color-secondary)' : 'var(--color-accent)',
                fontFamily: 'var(--font-graphik)',
                fontSize: '14px',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.5 : 1
              }}
            >
              Previous
            </button>

            <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    border: currentPage === page ? 'none' : '1px solid var(--color-success)',
                    background: currentPage === page ? 'var(--gradient-accent)' : 'transparent',
                    color: currentPage === page ? 'white' : 'var(--color-accent)',
                    fontFamily: 'var(--font-graphik)',
                    fontSize: '14px',
                    fontWeight: currentPage === page ? 500 : 400,
                    cursor: 'pointer'
                  }}
                >
                  {page}
                </button>
              ))}
            </div>

            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: '8px',
                border: '1px solid var(--color-success)',
                background: 'transparent',
                color: currentPage === totalPages ? 'var(--color-secondary)' : 'var(--color-accent)',
                fontFamily: 'var(--font-graphik)',
                fontSize: '14px',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.5 : 1
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}