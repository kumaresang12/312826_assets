import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_favorites, remove_favorite } from '../api-client';
import type { FavoriteResponse, FavoriteListParams } from '../types';

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<'all' | 'agent' | 'project'>('all');
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchFavorites = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: FavoriteListParams = {};
      if (typeFilter !== 'all') {
        params.type = typeFilter;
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
    fetchFavorites();
  }, [typeFilter]);

  const handleTypeChange = (type: 'all' | 'agent' | 'project') => {
    setTypeFilter(type);
  };

  const handleRemoveFavorite = async (favoriteId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (removingId) return;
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

  const handleItemClick = (item: FavoriteResponse) => {
    if (item.item_type === 'agent') {
      navigate(`/marketplace`);
    } else if (item.item_type === 'project') {
      navigate(`/projects`);
    }
  };

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{
            fontSize: '1.75rem',
            fontWeight: 600,
            color: 'var(--color-accent)',
            marginBottom: 'var(--space-2)'
          }}>
            Favorites
          </h1>
          <p style={{
            fontSize: '0.875rem',
            color: 'var(--color-primary)',
            marginBottom: 'var(--space-4)'
          }}>
            Your saved agents and projects
          </p>
        </div>

        <div className="filter-tabs" style={{
          display: 'flex',
          gap: 'var(--space-2)',
          marginBottom: 'var(--space-6)'
        }}>
          {(['all', 'agent', 'project'] as const).map((type) => (
            <button
              key={type}
              onClick={() => handleTypeChange(type)}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                borderRadius: '8px',
                border: typeFilter === type ? '2px solid var(--color-warning)' : '1px solid var(--color-border)',
                background: typeFilter === type ? 'rgba(70, 175, 184, 0.1)' : 'var(--color-secondary)',
                color: typeFilter === type ? 'var(--color-accent)' : 'var(--color-primary)',
                fontWeight: typeFilter === type ? 500 : 400,
                fontSize: '0.875rem',
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              {type === 'all' ? 'All' : type === 'agent' ? 'Agents' : 'Projects'}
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
            marginBottom: 'var(--space-4)'
          }}>
            {error}
          </div>
        )}

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '96px',
                borderRadius: '12px',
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
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No favorites yet</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Save agents or projects to quickly access them here.
            </p>
          </div>
        )}

        {!isLoading && favorites.length > 0 && (
          <div className="favorites-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: 'var(--space-4)'
          }}>
            {favorites.map((favorite) => (
              <div
                key={favorite.id}
                onClick={() => handleItemClick(favorite)}
                style={{
                  background: 'var(--color-secondary)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '12px',
                  padding: 'var(--space-4)',
                  cursor: 'pointer',
                  transition: 'box-shadow 0.15s, transform 0.15s',
                  position: 'relative'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0px 4px 16px rgba(0, 0, 0, 0.08)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{
                      display: 'inline-block',
                      padding: 'var(--space-1) var(--space-2)',
                      background: favorite.item_type === 'agent' ? 'rgba(70, 175, 184, 0.15)' : 'rgba(217, 164, 57, 0.15)',
                      color: favorite.item_type === 'agent' ? 'var(--color-warning)' : 'var(--color-gold-end)',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      textTransform: 'capitalize',
                      marginBottom: 'var(--space-2)'
                    }}>
                      {favorite.item_type}
                    </div>
                    <h3 style={{
                      fontSize: '1rem',
                      fontWeight: 500,
                      color: 'var(--color-accent)',
                      marginBottom: 'var(--space-1)',
                      lineHeight: 1.4
                    }}>
                      {favorite.item_name}
                    </h3>
                    {favorite.item_description && (
                      <p style={{
                        fontSize: '0.875rem',
                        color: 'var(--color-primary)',
                        lineHeight: 1.5,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical'
                      }}>
                        {favorite.item_description}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={(e) => handleRemoveFavorite(favorite.id, e)}
                    disabled={removingId === favorite.id}
                    style={{
                      padding: 'var(--space-1) var(--space-2)',
                      background: 'transparent',
                      border: '1px solid var(--color-border)',
                      borderRadius: '6px',
                      color: removingId === favorite.id ? 'var(--color-muted)' : 'var(--color-primary)',
                      fontSize: '0.75rem',
                      cursor: removingId === favorite.id ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s',
                      whiteSpace: 'nowrap'
                    }}
                    onMouseEnter={(e) => {
                      if (removingId !== favorite.id) {
                        e.currentTarget.style.borderColor = '#DC2626';
                        e.currentTarget.style.color = '#DC2626';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--color-border)';
                      e.currentTarget.style.color = 'var(--color-primary)';
                    }}
                  >
                    {removingId === favorite.id ? 'Removing...' : 'Remove'}
                  </button>
                </div>
                <div style={{
                  marginTop: 'var(--space-3)',
                  paddingTop: 'var(--space-3)',
                  borderTop: '1px solid var(--color-border)',
                  fontSize: '0.75rem',
                  color: 'var(--color-primary)'
                }}>
                  Added {new Date(favorite.created_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}