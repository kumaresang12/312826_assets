import React, { useState, useEffect } from 'react';
import type { FavoriteResponse, FavoriteListParams } from '../types';
import { get_favorites, delete_favorite, BASE } from '../api-client';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [itemTypeFilter, setItemTypeFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);

  const fetchFavorites = async (params: FavoriteListParams = {}) => {
    setIsLoading(true);
    setError(null);
    try {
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
    const params: FavoriteListParams = {
      page: currentPage,
      page_size: 20
    };
    if (itemTypeFilter) {
      params.item_type = itemTypeFilter as 'project' | 'journey' | 'step';
    }
    fetchFavorites(params);
  }, [itemTypeFilter, currentPage]);

  const handleTypeFilter = (type: string | null) => {
    setItemTypeFilter(type);
    setCurrentPage(1);
  };

  const handleRemoveFavorite = async (id: string) => {
    if (!window.confirm('Remove from favorites?')) return;
    try {
      await delete_favorite(id);
      setFavorites(prev => prev.filter(f => f.id !== id));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getBadgeColor = (type: string) => {
    const colors: Record<string, string> = {
      project: '#3B82F6',
      journey: '#8B5CF6',
      step: '#10B981'
    };
    return colors[type] || '#6B7280';
  };

  const columns: Column<FavoriteResponse>[] = [
    {
      key: 'item_name',
      header: 'Name',
      render: (value) => <span style={{ fontWeight: 500 }}>{String(value)}</span>
    },
    {
      key: 'item_type',
      header: 'Type',
      render: (value) => (
        <span
          style={{
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: 'var(--radius-full)',
            backgroundColor: getBadgeColor(String(value)),
            color: '#FFFFFF',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 500,
            textTransform: 'capitalize'
          }}
        >
          {String(value)}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Added',
      render: (value) => formatDate(String(value))
    }
  ];

  const typeOptions = [
    { value: null, label: 'All' },
    { value: 'project', label: 'Projects' },
    { value: 'journey', label: 'Journeys' },
    { value: 'step', label: 'Steps' }
  ];

  return (
    <Layout>
      <div className="main-wrapper">
        <div className="topbar">
          <div className="logo-section">
            <div className="logo-icon">
              <img src={`${BASE}/icons/logo.svg`} alt="logo" style={{ width: 24, height: 24 }} />
            </div>
            <span className="logo-text">
              <span className="logo-text-bold">Koda</span>
              <span className="logo-text-light">agent</span>
            </span>
          </div>
          <div className="topbar-actions">
            <button className="action-btn">
              <img src={`${BASE}/icons/search.svg`} alt="search" />
            </button>
            <button className="action-btn">
              <img src={`${BASE}/icons/bell.svg`} alt="notifications" />
              <span className="notification-dot"></span>
            </button>
          </div>
        </div>
        <main className="page-content" style={{ flex: 1, padding: 'var(--space-6)', overflowY: 'auto' }}>
          <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
            <h1 style={{
              fontFamily: 'var(--font-inter)',
              fontSize: '24px',
              fontWeight: 500,
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-2)'
            }}>
              Favorites
            </h1>
            <p style={{
              fontFamily: 'var(--font-graphik)',
              fontSize: 'var(--font-size-base)',
              color: 'var(--color-secondary)'
            }}>
              Your saved projects, journeys, and steps
            </p>
          </div>
          <div className="type-tabs" style={{
            display: 'flex',
            gap: 'var(--space-2)',
            marginBottom: 'var(--space-6)'
          }}>
            {typeOptions.map((opt) => (
              <button
                key={opt.label}
                onClick={() => handleTypeFilter(opt.value)}
                style={{
                  padding: 'var(--space-2) var(--space-4)',
                  borderRadius: 'var(--radius-full)',
                  border: 'none',
                  background: itemTypeFilter === opt.value ? 'var(--color-bg)' : 'var(--color-error)',
                  color: itemTypeFilter === opt.value ? 'var(--color-primary)' : 'var(--color-secondary)',
                  fontFamily: 'var(--font-inter)',
                  fontSize: 'var(--font-size-base)',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                {opt.label}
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
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <span>{error}</span>
              <button
                onClick={() => fetchFavorites({ page: currentPage, item_type: itemTypeFilter as 'project' | 'journey' | 'step' | undefined })}
                style={{
                  background: 'var(--color-bg)',
                  color: 'var(--color-primary)',
                  border: 'none',
                  padding: 'var(--space-2) var(--space-4)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer'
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
                  height: '48px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite'
                }} />
              ))}
            </div>
          )}
          {!isLoading && favorites.length === 0 && !error && (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-text-secondary)'
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-secondary)' }}>No favorites yet</p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-secondary)' }}>
                Start by adding projects, journeys, or steps to your favorites.
              </p>
            </div>
          )}
          {!isLoading && favorites.length > 0 && (
            <div className="data-table-wrapper" style={{
              background: 'var(--color-primary)',
              borderRadius: 'var(--radius-xl)',
              boxShadow: '0px 4px 27px 0px var(--color-shadow)',
              overflow: 'hidden'
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {columns.map((col) => (
                      <th
                        key={String(col.key)}
                        style={{
                          textAlign: 'left',
                          padding: '16px 20px',
                          borderBottom: '1px solid var(--color-success)',
                          fontFamily: 'var(--font-graphik)',
                          fontSize: 'var(--font-size-sm)',
                          fontWeight: 500,
                          color: 'var(--color-secondary)'
                        }}
                      >
                        {col.header}
                      </th>
                    ))}
                    <th
                      style={{
                        textAlign: 'right',
                        padding: '16px 20px',
                        borderBottom: '1px solid var(--color-success)',
                        fontFamily: 'var(--font-graphik)',
                        fontSize: 'var(--font-size-sm)',
                        fontWeight: 500,
                        color: 'var(--color-secondary)'
                      }}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {favorites.map((row) => (
                    <tr key={row.id}>
                      {columns.map((col) => (
                        <td
                          key={String(col.key)}
                          style={{
                            padding: '16px 20px',
                            borderBottom: '1px solid var(--color-success)',
                            fontFamily: 'var(--font-inter)',
                            fontSize: 'var(--font-size-base)',
                            color: 'var(--color-accent)'
                          }}
                        >
                          {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                        </td>
                      ))}
                      <td
                        style={{
                          padding: '16px 20px',
                          borderBottom: '1px solid var(--color-success)',
                          textAlign: 'right'
                        }}
                      >
                        <button
                          className="remove-button"
                          onClick={() => handleRemoveFavorite(row.id)}
                          style={{
                            padding: 'var(--space-2) var(--space-3)',
                            borderRadius: 'var(--radius-md)',
                            border: '1px solid #FCA5A5',
                            background: 'transparent',
                            color: '#DC2626',
                            fontFamily: 'var(--font-inter)',
                            fontSize: 'var(--font-size-sm)',
                            fontWeight: 500,
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                          }}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!isLoading && totalPages > 1 && (
            <div className="pagination-bar" style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--space-2)',
              marginTop: 'var(--space-6)'
            }}>
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                style={{
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-success)',
                  background: 'var(--color-primary)',
                  color: currentPage === 1 ? 'var(--color-secondary)' : 'var(--color-accent)',
                  fontFamily: 'var(--font-inter)',
                  fontSize: 'var(--font-size-sm)',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  opacity: currentPage === 1 ? 0.5 : 1
                }}
              >
                Previous
              </button>
              <span style={{
                fontFamily: 'var(--font-inter)',
                fontSize: 'var(--font-size-base)',
                color: 'var(--color-accent)',
                padding: '0 var(--space-4)'
              }}>
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                style={{
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-success)',
                  background: 'var(--color-primary)',
                  color: currentPage === totalPages ? 'var(--color-secondary)' : 'var(--color-accent)',
                  fontFamily: 'var(--font-inter)',
                  fontSize: 'var(--font-size-sm)',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                  opacity: currentPage === totalPages ? 0.5 : 1
                }}
              >
                Next
              </button>
            </div>
          )}
        </main>
      </div>
    </Layout>
  );
}