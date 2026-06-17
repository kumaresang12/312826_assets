import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable, { Column } from '../components/DataTable';
import type { FavoriteResponse, FavoriteListParams } from '../types';
import { BASE } from '../api-client';

const ITEM_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;

const BADGE_COLORS: Record<string, string> = {
  project: '#6366f1',
  marketplace_item: '#8b5cf6',
  chat: '#22c55e'
};

async function get_favorites(params: FavoriteListParams = {}): Promise<{ items: FavoriteResponse[]; pagination: { page: number; page_size: number; total_items: number; total_pages: number } }> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorites/${favorite_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const fetchFavorites = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: FavoriteListParams = {
        page: currentPage,
        page_size: 20
      };
      if (typeFilter) {
        params.item_type = typeFilter;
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

  const handleRemoveFavorite = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRemovingId(id);
    try {
      await remove_favorite(id);
      setToast('Removed from favorites');
      fetchFavorites();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRemovingId(null);
    }
  };

  const navigateToItem = (item: FavoriteResponse) => {
    const typeRoutes: Record<string, string> = {
      project: '/projects',
      marketplace_item: '/marketplace',
      chat: '/chats'
    };
    const basePath = typeRoutes[item.item_type] || '/';
    navigate(`${basePath}/${item.item_id}`);
  };

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const columns: Column<FavoriteResponse>[] = [
    {
      key: 'item_name',
      header: 'Name',
      render: (_, row) => (
        <span style={{ color: 'var(--color-accent)', fontWeight: 500, cursor: 'pointer' }}>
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
            padding: 'var(--space-1) var(--space-2)',
            borderRadius: '4px',
            backgroundColor: BADGE_COLORS[String(value)] || 'var(--color-secondary)',
            color: 'var(--color-primary)',
            fontSize: '12px',
            fontWeight: 500,
            textTransform: 'capitalize'
          }}
        >
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Added',
      render: (value) => (
        <span style={{ color: 'var(--color-secondary)', fontSize: '14px' }}>
          {formatDate(String(value))}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          onClick={(e) => handleRemoveFavorite(row.id, e)}
          disabled={removingId === row.id}
          style={{
            padding: 'var(--space-1) var(--space-3)',
            border: '1px solid var(--color-border)',
            borderRadius: '6px',
            background: 'transparent',
            color: 'var(--color-secondary)',
            fontSize: '13px',
            cursor: removingId === row.id ? 'not-allowed' : 'pointer',
            opacity: removingId === row.id ? 0.6 : 1
          }}
        >
          {removingId === row.id ? 'Removing...' : 'Remove'}
        </button>
      )
    }
  ];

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
            color: 'var(--color-accent)',
            letterSpacing: '-0.5px'
          }}>
            Favorites
          </h1>
          <p style={{
            fontFamily: 'var(--font-graphik)',
            fontSize: '14px',
            color: 'var(--color-secondary)',
            marginTop: 'var(--space-2)'
          }}>
            Your starred items for quick access
          </p>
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
                color: 'white',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              Retry
            </button>
          </div>
        )}

        <div className="filter-bar" style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-6)',
          padding: 'var(--space-4)',
          background: 'var(--color-error)',
          borderRadius: '12px'
        }}>
          <label style={{
            fontFamily: 'var(--font-graphik)',
            fontSize: '14px',
            color: 'var(--color-secondary)'
          }}>
            Filter by Type:
          </label>
          <select
            value={typeFilter || ''}
            onChange={(e) => handleTypeFilter(e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-success)',
              borderRadius: '8px',
              background: 'var(--color-primary)',
              fontFamily: 'var(--font-inter)',
              fontSize: '14px',
              color: 'var(--color-accent)',
              minWidth: '180px',
              cursor: 'pointer'
            }}
          >
            <option value="">All Types</option>
            {ITEM_TYPE_OPTIONS.map((type) => (
              <option key={type} value={type}>
                {type.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </option>
            ))}
          </select>
        </div>

        <div className="favorites-list">
          {isLoading && (
            <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-row" style={{
                  height: '48px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'shimmer 1.5s infinite'
                }} />
              ))}
            </div>
          )}

          {!isLoading && favorites.length === 0 && (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-secondary)'
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500 }}>No favorites yet</p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                Star items to add them here!
              </p>
            </div>
          )}

          {!isLoading && favorites.length > 0 && (
            <DataTable<FavoriteResponse>
              columns={columns}
              data={favorites}
              onRowClick={navigateToItem}
            />
          )}
        </div>

        {!isLoading && totalPages > 1 && (
          <div className="pagination-bar" style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 'var(--space-2)',
            marginTop: 'var(--space-6)',
            padding: 'var(--space-4)'
          }}>
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-success)',
                borderRadius: '6px',
                background: currentPage === 1 ? 'var(--color-success)' : 'var(--color-primary)',
                color: 'var(--color-accent)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.5 : 1,
                fontSize: '14px'
              }}
            >
              Previous
            </button>
            <span style={{
              fontFamily: 'var(--font-graphik)',
              fontSize: '14px',
              color: 'var(--color-secondary)',
              padding: '0 var(--space-4)'
            }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-success)',
                borderRadius: '6px',
                background: currentPage === totalPages ? 'var(--color-success)' : 'var(--color-primary)',
                color: 'var(--color-accent)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.5 : 1,
                fontSize: '14px'
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </Layout>
  );
}