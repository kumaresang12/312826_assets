import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable, { Column } from '../components/DataTable';
import { get_favorites, remove_favorite, BASE } from '../api-client';
import type { FavoriteResponse, FavoriteListParams } from '../types';
import { FAVORITE_TYPE_OPTIONS } from '../types';

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchFavorites = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: FavoriteListParams = {
        page: currentPage,
        page_size: 20
      };
      if (typeFilter) {
        params.type = typeFilter as FavoriteListParams['type'];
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
  }, [typeFilter, currentPage]);

  const handleTypeFilter = (value: string) => {
    setTypeFilter(value || null);
    setCurrentPage(1);
  };

  const handleRemoveFavorite = async (id: string) => {
    if (!window.confirm('Remove from favorites?')) return;
    setRemovingId(id);
    try {
      await remove_favorite(id);
      setFavorites(prev => prev.filter(f => f.id !== id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRemovingId(null);
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const navigateToItem = (item: FavoriteResponse) => {
    switch (item.item_type) {
      case 'project':
        navigate(`/projects/${item.item_id}`);
        break;
      case 'journey':
        navigate(`/projects`);
        break;
      case 'chat':
        navigate(`/chat/${item.item_id}`);
        break;
    }
  };

  const badgeColors: Record<string, string> = {
    project: '#3B82F6',
    journey: '#10B981',
    chat: '#8B5CF6'
  };

  const columns: Column<FavoriteResponse>[] = [
    {
      key: 'item_name',
      header: 'Name',
      render: (_, row) => (
        <span 
          style={{ 
            color: 'var(--color-bg)', 
            cursor: 'pointer',
            fontWeight: 500
          }}
          onClick={(e) => {
            e.stopPropagation();
            navigateToItem(row);
          }}
        >
          {row.item_name}
        </span>
      )
    },
    {
      key: 'item_type',
      header: 'Type',
      render: (value) => (
        <span
          style={{
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: '12px',
            fontSize: '12px',
            fontWeight: 500,
            color: '#FFFFFF',
            backgroundColor: badgeColors[String(value)] || '#6B7280',
            textTransform: 'capitalize'
          }}
        >
          {String(value)}
        </span>
      )
    },
    {
      key: 'id',
      header: '',
      render: (_, row) => (
        <button
          className="remove-btn"
          onClick={(e) => {
            e.stopPropagation();
            handleRemoveFavorite(row.id);
          }}
          disabled={removingId === row.id}
          style={{
            background: 'transparent',
            border: 'none',
            cursor: removingId === row.id ? 'not-allowed' : 'pointer',
            padding: 'var(--space-2)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: removingId === row.id ? 0.5 : 1,
            transition: 'background 0.2s ease'
          }}
          title="Remove from favorites"
        >
          <img 
            src={`${BASE}/icons/heart-filled.svg`} 
            alt="Remove" 
            style={{ width: 20, height: 20 }}
            onError={(e) => {
              (e.target as HTMLImageElement).src = `${BASE}/icons/star-01.svg`;
            }}
          />
        </button>
      )
    }
  ];

  return (
    <Layout>
      <main className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{
            fontFamily: 'var(--font-inter)',
            fontSize: '28px',
            fontWeight: 500,
            color: 'var(--color-accent)',
            letterSpacing: '-0.56px'
          }}>
            Favorites
          </h1>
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
              onClick={fetchFavorites}
              style={{
                background: '#DC2626',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '4px',
                padding: 'var(--space-1) var(--space-3)',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              Retry
            </button>
          </div>
        )}
        <div className="toolbar" style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-4)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <label 
              htmlFor="type-filter"
              style={{
                fontFamily: 'var(--font-graphik)',
                fontSize: '14px',
                color: 'var(--color-secondary)'
              }}
            >
              Type:
            </label>
            <select
              id="type-filter"
              value={typeFilter || ''}
              onChange={(e) => handleTypeFilter(e.target.value)}
              style={{
                height: '36px',
                padding: '0 var(--space-3)',
                background: 'var(--color-error)',
                border: '1px solid var(--color-success)',
                borderRadius: '8px',
                fontFamily: 'var(--font-inter)',
                fontSize: '14px',
                color: 'var(--color-accent)',
                cursor: 'pointer',
                minWidth: '140px'
              }}
            >
              <option value="">All Types</option>
              {FAVORITE_TYPE_OPTIONS.map(type => (
                <option key={type} value={type} style={{ textTransform: 'capitalize' }}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="data-table-wrapper" style={{
          background: 'var(--color-primary)',
          borderRadius: '12px',
          border: '1px solid var(--color-success)',
          overflow: 'hidden'
        }}>
          {isLoading ? (
            <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', padding: 'var(--space-4)' }}>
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
          ) : !isLoading && favorites.length === 0 ? (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-text-secondary)'
            }}>
              <img 
                src={`${BASE}/icons/star-01.svg`} 
                alt="No favorites" 
                style={{ width: 48, height: 48, opacity: 0.3, marginBottom: 'var(--space-4)' }}
              />
              <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-secondary)' }}>No favorites yet</p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-secondary)' }}>
                Start adding projects, journeys, or chats to your favorites.
              </p>
            </div>
          ) : (
            <DataTable<FavoriteResponse>
              columns={columns}
              data={favorites}
              onRowClick={navigateToItem}
              emptyMessage="No favorites found."
            />
          )}
        </div>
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
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                border: '1px solid var(--color-success)',
                background: currentPage === 1 ? 'var(--color-error)' : 'var(--color-primary)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: currentPage === 1 ? 0.5 : 1
              }}
            >
              <img src={`${BASE}/icons/chevron-left.svg`} alt="Previous" style={{ width: 16, height: 16 }} />
            </button>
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
                  onClick={() => handlePageChange(pageNum)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    border: currentPage === pageNum ? '2px solid var(--color-bg)' : '1px solid var(--color-success)',
                    background: currentPage === pageNum ? 'rgba(70, 175, 184, 0.1)' : 'var(--color-primary)',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-inter)',
                    fontSize: '14px',
                    fontWeight: currentPage === pageNum ? 600 : 400,
                    color: currentPage === pageNum ? 'var(--color-bg)' : 'var(--color-secondary)'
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
                borderRadius: '8px',
                border: '1px solid var(--color-success)',
                background: currentPage === totalPages ? 'var(--color-error)' : 'var(--color-primary)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: currentPage === totalPages ? 0.5 : 1
              }}
            >
              <img src={`${BASE}/icons/chevron-right.svg`} alt="Next" style={{ width: 16, height: 16 }} />
            </button>
          </div>
        )}
      </main>
      <style>{`
        .data-table-wrapper .table-wrap {
          overflow-x: auto;
        }
        .data-table-wrapper .data-table {
          width: 100%;
          border-collapse: collapse;
        }
        .data-table-wrapper .data-table th {
          text-align: left;
          padding: var(--space-3) var(--space-4);
          font-family: var(--font-graphik);
          font-size: 12px;
          font-weight: 500;
          color: var(--color-secondary);
          background: var(--color-error);
          border-bottom: 1px solid var(--color-success);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .data-table-wrapper .data-table td {
          padding: var(--space-3) var(--space-4);
          font-family: var(--font-graphik);
          font-size: 14px;
          color: var(--color-accent);
          border-bottom: 1px solid var(--color-success);
        }
        .data-table-wrapper .data-table tbody tr {
          transition: background 0.15s ease;
        }
        .data-table-wrapper .data-table tbody tr:hover {
          background: rgba(70, 175, 184, 0.05);
        }
        .data-table-wrapper .data-table tbody tr.clickable {
          cursor: pointer;
        }
        .remove-btn:hover {
          background: rgba(220, 38, 38, 0.1) !important;
        }
        @keyframes skeleton-pulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </Layout>
  );
}