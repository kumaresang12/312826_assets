import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_favorites, remove_favorite } from '../api-client';
import type { FavoriteResponse, FavoriteListParams } from '../types';

const FAVORITE_ITEM_TYPE_OPTIONS = ['agent', 'project', 'chat'] as const;

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchFavorites = async (itemType?: string | null) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: FavoriteListParams = {};
      if (itemType) {
        params.item_type = itemType as 'agent' | 'project' | 'chat';
      }
      const response = await get_favorites(params);
      setFavorites(response.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFavorites(typeFilter);
  }, [typeFilter]);

  const handleTypeFilter = (type: string | null) => {
    setTypeFilter(type);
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

  const handleNavigateToItem = (favorite: FavoriteResponse) => {
    const basePath = favorite.item_type === 'agent' ? '/agents' 
      : favorite.item_type === 'project' ? '/projects' 
      : '/chats';
    navigate(`${basePath}/${favorite.item_id}`);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getBadgeColor = (type: string) => {
    switch (type) {
      case 'agent': return '#8B5CF6';
      case 'project': return '#3B82F6';
      case 'chat': return '#10B981';
      default: return 'var(--color-primary)';
    }
  };

  return (
    <Layout>
      <main className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ 
            fontSize: 'var(--font-heading-lg)', 
            fontWeight: 600, 
            color: 'var(--color-accent)',
            marginBottom: 'var(--space-2)'
          }}>
            Favorites
          </h1>
          <p style={{ 
            fontSize: 'var(--font-caption)', 
            color: 'var(--color-primary)' 
          }}>
            Your saved agents, projects, and chats
          </p>
        </div>

        <div className="filter-tabs" style={{ 
          display: 'flex', 
          gap: 'var(--space-2)', 
          marginBottom: 'var(--space-6)' 
        }}>
          <button
            onClick={() => handleTypeFilter(null)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border)',
              background: typeFilter === null ? 'var(--color-accent)' : 'var(--color-secondary)',
              color: typeFilter === null ? 'var(--color-secondary)' : 'var(--color-accent)',
              fontSize: 'var(--font-caption)',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            All
          </button>
          {FAVORITE_ITEM_TYPE_OPTIONS.map((type) => (
            <button
              key={type}
              onClick={() => handleTypeFilter(type)}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-border)',
                background: typeFilter === type ? 'var(--color-accent)' : 'var(--color-secondary)',
                color: typeFilter === type ? 'var(--color-secondary)' : 'var(--color-accent)',
                fontSize: 'var(--font-caption)',
                fontWeight: 500,
                cursor: 'pointer',
                textTransform: 'capitalize',
                transition: 'all 0.2s ease'
              }}
            >
              {type}s
            </button>
          ))}
        </div>

        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: 'var(--radius-sm)',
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
                height: '72px',
                borderRadius: 'var(--radius-sm)',
                background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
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
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>
              No favorites yet
            </p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Start adding agents, projects, or chats to your favorites.
            </p>
          </div>
        )}

        {!isLoading && favorites.length > 0 && (
          <div className="favorites-list" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {favorites.map((favorite) => (
              <div
                key={favorite.id}
                onClick={() => handleNavigateToItem(favorite)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-4)',
                  background: 'var(--color-secondary)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  transition: 'box-shadow 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0px 4px 12px rgba(0, 0, 0, 0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flex: 1 }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--color-light)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 'var(--font-body)',
                    fontWeight: 500,
                    color: 'var(--color-accent)'
                  }}>
                    {favorite.item_name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{
                      fontSize: 'var(--font-body)',
                      fontWeight: 500,
                      color: 'var(--color-accent)',
                      marginBottom: 'var(--space-1)'
                    }}>
                      {favorite.item_name}
                    </p>
                    <p style={{
                      fontSize: 'var(--font-overline)',
                      color: 'var(--color-primary)'
                    }}>
                      Added {formatDate(favorite.created_at)}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <span style={{
                    padding: 'var(--space-1) var(--space-2)',
                    borderRadius: 'var(--radius-sm)',
                    background: getBadgeColor(favorite.item_type),
                    color: 'var(--color-secondary)',
                    fontSize: 'var(--font-overline)',
                    fontWeight: 500,
                    textTransform: 'capitalize'
                  }}>
                    {favorite.item_type}
                  </span>
                  <button
                    onClick={(e) => handleRemoveFavorite(e, favorite.id)}
                    disabled={removingId === favorite.id}
                    style={{
                      padding: 'var(--space-2) var(--space-3)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--color-border)',
                      background: 'var(--color-secondary)',
                      color: removingId === favorite.id ? 'var(--color-primary)' : '#DC2626',
                      fontSize: 'var(--font-overline)',
                      fontWeight: 500,
                      cursor: removingId === favorite.id ? 'not-allowed' : 'pointer',
                      opacity: removingId === favorite.id ? 0.6 : 1,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {removingId === favorite.id ? 'Removing…' : 'Remove'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </Layout>
  );
}