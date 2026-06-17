import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { FavoriteResponse, FavoriteType } from '../types';
import { get_favorites, remove_favorite } from '../api-client';
import Layout from '../components/Layout';

const TYPE_BADGE_COLORS: Record<FavoriteType, string> = {
  agent: '#8B5CF6',
  project: '#3B82F6',
  chat: '#10B981'
};

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchFavorites = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: { type?: FavoriteType; page: number; page_size: number } = {
        page,
        page_size: 20
      };
      if (typeFilter) {
        params.type = typeFilter as FavoriteType;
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
  }, [typeFilter, page]);

  const handleTypeFilter = (type: string | null) => {
    setTypeFilter(type);
    setPage(1);
  };

  const handleRemoveFavorite = async (e: React.MouseEvent, favoriteId: string) => {
    e.stopPropagation();
    if (!window.confirm('Remove this item from favorites?')) return;
    setRemovingId(favoriteId);
    try {
      await remove_favorite(favoriteId);
      setFavorites((prev) => prev.filter((f) => f.id !== favoriteId));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRemovingId(null);
    }
  };

  const navigateToItem = (favorite: FavoriteResponse) => {
    const basePath = favorite.item_type === 'agent' ? '/marketplace' :
                     favorite.item_type === 'project' ? '/projects' :
                     '/chats';
    navigate(`${basePath}/${favorite.item_id}`);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{
            fontSize: 'var(--font-size-2xl)',
            fontWeight: 'var(--font-weight-semibold)',
            color: 'var(--color-accent)',
            marginBottom: 'var(--space-2)'
          }}>
            Favorites
          </h1>
          <p style={{
            fontSize: 'var(--font-size-md)',
            color: 'var(--color-primary)'
          }}>
            Your saved agents, projects, and chats
          </p>
        </div>

        <div className="type-tabs" style={{
          display: 'flex',
          gap: 'var(--space-2)',
          marginBottom: 'var(--space-6)',
          borderBottom: '1px solid var(--color-border)',
          paddingBottom: 'var(--space-3)'
        }}>
          <button
            onClick={() => handleTypeFilter(null)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              background: typeFilter === null ? 'var(--color-surface)' : 'transparent',
              color: typeFilter === null ? 'var(--color-secondary)' : 'var(--color-primary)',
              fontSize: 'var(--font-size-md)',
              fontWeight: 'var(--font-weight-medium)',
              cursor: 'pointer',
              transition: 'background 0.2s, color 0.2s'
            }}
          >
            All
          </button>
          <button
            onClick={() => handleTypeFilter('agent')}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              background: typeFilter === 'agent' ? 'var(--color-surface)' : 'transparent',
              color: typeFilter === 'agent' ? 'var(--color-secondary)' : 'var(--color-primary)',
              fontSize: 'var(--font-size-md)',
              fontWeight: 'var(--font-weight-medium)',
              cursor: 'pointer',
              transition: 'background 0.2s, color 0.2s'
            }}
          >
            Agents
          </button>
          <button
            onClick={() => handleTypeFilter('project')}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              background: typeFilter === 'project' ? 'var(--color-surface)' : 'transparent',
              color: typeFilter === 'project' ? 'var(--color-secondary)' : 'var(--color-primary)',
              fontSize: 'var(--font-size-md)',
              fontWeight: 'var(--font-weight-medium)',
              cursor: 'pointer',
              transition: 'background 0.2s, color 0.2s'
            }}
          >
            Projects
          </button>
          <button
            onClick={() => handleTypeFilter('chat')}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              background: typeFilter === 'chat' ? 'var(--color-surface)' : 'transparent',
              color: typeFilter === 'chat' ? 'var(--color-secondary)' : 'var(--color-primary)',
              fontSize: 'var(--font-size-md)',
              fontWeight: 'var(--font-weight-medium)',
              cursor: 'pointer',
              transition: 'background 0.2s, color 0.2s'
            }}
          >
            Chats
          </button>
        </div>

        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
            color: '#DC2626',
            marginBottom: 'var(--space-4)'
          }}>
            {error}
          </div>
        )}

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '48px',
                borderRadius: '4px',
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
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>No favorites yet</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Start adding agents, projects, or chats to your favorites to see them here.
            </p>
          </div>
        )}

        {!isLoading && favorites.length > 0 && (
          <div className="favorites-list" style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-3)'
          }}>
            {favorites.map((favorite) => (
              <div
                key={favorite.id}
                onClick={() => navigateToItem(favorite)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-4)',
                  background: 'var(--color-secondary)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  transition: 'box-shadow 0.2s, transform 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = 'var(--shadow-card)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flex: 1 }}>
                  <span style={{
                    fontSize: 'var(--font-size-md)',
                    fontWeight: 'var(--font-weight-medium)',
                    color: 'var(--color-accent)'
                  }}>
                    {favorite.item_name}
                  </span>
                  <span style={{
                    padding: 'var(--space-1) var(--space-2)',
                    borderRadius: 'var(--radius-sm)',
                    background: TYPE_BADGE_COLORS[favorite.item_type],
                    color: 'var(--color-secondary)',
                    fontSize: 'var(--font-size-xs)',
                    fontWeight: 'var(--font-weight-medium)',
                    textTransform: 'capitalize'
                  }}>
                    {favorite.item_type}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                  <span style={{
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-primary)'
                  }}>
                    {formatDate(favorite.created_at)}
                  </span>
                  <button
                    onClick={(e) => handleRemoveFavorite(e, favorite.id)}
                    disabled={removingId === favorite.id}
                    style={{
                      padding: 'var(--space-1) var(--space-2)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      background: 'transparent',
                      color: removingId === favorite.id ? 'var(--color-muted)' : 'var(--color-error)',
                      fontSize: 'var(--font-size-sm)',
                      cursor: removingId === favorite.id ? 'not-allowed' : 'pointer',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      if (removingId !== favorite.id) {
                        e.currentTarget.style.background = '#FEF2F2';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    {removingId === favorite.id ? 'Removing…' : 'Remove'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && totalPages > 1 && (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 'var(--space-3)',
            marginTop: 'var(--space-6)'
          }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-secondary)',
                color: page === 1 ? 'var(--color-muted)' : 'var(--color-accent)',
                fontSize: 'var(--font-size-md)',
                cursor: page === 1 ? 'not-allowed' : 'pointer'
              }}
            >
              Previous
            </button>
            <span style={{
              fontSize: 'var(--font-size-md)',
              color: 'var(--color-primary)'
            }}>
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-secondary)',
                color: page === totalPages ? 'var(--color-muted)' : 'var(--color-accent)',
                fontSize: 'var(--font-size-md)',
                cursor: page === totalPages ? 'not-allowed' : 'pointer'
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