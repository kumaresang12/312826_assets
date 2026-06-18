import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_favorites, remove_favorite } from '../api-client';
import type { FavoriteResponse, FavoriteListParams } from '../types';
import { FAVORITE_ITEM_TYPE_OPTIONS } from '../types';

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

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
      page_size: 20,
    };
    if (typeFilter) {
      params.item_type = typeFilter as FavoriteListParams['item_type'];
    }
    fetchFavorites(params);
  }, [currentPage, typeFilter]);

  const handleTypeFilter = (type: string | null) => {
    setTypeFilter(type);
    setCurrentPage(1);
  };

  const handleRemoveFavorite = async (id: string) => {
    setRemovingId(id);
    try {
      await remove_favorite(id);
      setFavorites((prev) => prev.filter((f) => f.id !== id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRemovingId(null);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const navigateToItem = (favorite: FavoriteResponse) => {
    const basePath = favorite.item_type === 'agent' ? '/marketplace' :
                     favorite.item_type === 'project' ? '/projects' :
                     '/chats';
    navigate(`${basePath}/${favorite.item_id}`);
  };

  const columns: Column<FavoriteResponse>[] = [
    {
      key: 'item_name',
      header: 'Name',
      render: (_, row) => (
        <button
          onClick={(e) => { e.stopPropagation(); navigateToItem(row); }}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--color-accent)',
            fontWeight: 500,
            cursor: 'pointer',
            padding: 0,
            fontSize: 14,
            textDecoration: 'underline',
          }}
        >
          {row.item_name || 'Unnamed'}
        </button>
      ),
    },
    {
      key: 'item_type',
      header: 'Type',
      render: (value) => {
        const colors: Record<string, string> = {
          agent: '#8B5CF6',
          project: '#3B82F6',
          chat: '#10B981',
        };
        const color = colors[value as string] || 'var(--color-primary)';
        return (
          <span
            style={{
              display: 'inline-block',
              padding: 'var(--space-1) var(--space-2)',
              borderRadius: 4,
              background: color,
              color: 'var(--color-secondary)',
              fontSize: 12,
              fontWeight: 500,
              textTransform: 'capitalize',
            }}
          >
            {value as string}
          </span>
        );
      },
    },
    {
      key: 'created_at',
      header: 'Added',
      render: (value) => {
        const date = new Date(value as string);
        return date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
      },
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          onClick={(e) => { e.stopPropagation(); handleRemoveFavorite(row.id); }}
          disabled={removingId === row.id}
          style={{
            padding: 'var(--space-1) var(--space-3)',
            background: removingId === row.id ? 'var(--color-muted)' : 'var(--color-error)',
            color: 'var(--color-accent)',
            border: '1px solid var(--color-border)',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 500,
            cursor: removingId === row.id ? 'not-allowed' : 'pointer',
          }}
        >
          {removingId === row.id ? 'Removing…' : 'Remove'}
        </button>
      ),
    },
  ];

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-accent)', margin: 0 }}>
            Favorites
          </h1>
          <p style={{ fontSize: 14, color: 'var(--color-primary)', marginTop: 'var(--space-2)' }}>
            Your saved agents, projects, and chats
          </p>
        </div>

        <div className="filter-tabs" style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
          <button
            onClick={() => handleTypeFilter(null)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: typeFilter === null ? 'var(--color-accent)' : 'var(--color-light)',
              color: typeFilter === null ? 'var(--color-secondary)' : 'var(--color-accent)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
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
                background: typeFilter === type ? 'var(--color-accent)' : 'var(--color-light)',
                color: typeFilter === type ? 'var(--color-secondary)' : 'var(--color-accent)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 500,
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {type}s
            </button>
          ))}
        </div>

        {error && (
          <div
            className="error-banner"
            role="alert"
            style={{
              padding: 'var(--space-3) var(--space-4)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: 6,
              color: '#DC2626',
              marginBottom: 'var(--space-4)',
            }}
          >
            {error}
          </div>
        )}

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="skeleton-row"
                style={{
                  height: 48,
                  borderRadius: 4,
                  background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite',
                }}
              />
            ))}
          </div>
        )}

        {!isLoading && favorites.length === 0 && (
          <div
            className="empty-state"
            style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-text-secondary)',
            }}
          >
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No favorites yet</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Save agents, projects, or chats to quickly access them here.
            </p>
          </div>
        )}

        {!isLoading && favorites.length > 0 && (
          <div
            className="data-table-wrapper"
            style={{
              background: 'var(--color-secondary)',
              border: '1px solid var(--color-border)',
              borderRadius: 12,
              overflow: 'hidden',
            }}
          >
            <DataTable<FavoriteResponse>
              columns={columns}
              data={favorites}
              onRowClick={navigateToItem}
            />
          </div>
        )}

        {!isLoading && totalPages > 1 && (
          <div
            className="pagination-bar"
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 'var(--space-2)',
              marginTop: 'var(--space-6)',
            }}
          >
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                background: currentPage === 1 ? 'var(--color-muted)' : 'var(--color-light)',
                color: 'var(--color-accent)',
                border: '1px solid var(--color-border)',
                borderRadius: 6,
                fontSize: 14,
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
              }}
            >
              Previous
            </button>
            <span style={{ fontSize: 14, color: 'var(--color-primary)' }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                background: currentPage === totalPages ? 'var(--color-muted)' : 'var(--color-light)',
                color: 'var(--color-accent)',
                border: '1px solid var(--color-border)',
                borderRadius: 6,
                fontSize: 14,
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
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