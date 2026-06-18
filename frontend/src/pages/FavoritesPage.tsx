import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_favorites, remove_favorite } from '../api-client';
import type { FavoriteResponse, FavoriteItemType } from '../types';
import { FAVORITE_ITEM_TYPE_OPTIONS } from '../types';

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<FavoriteItemType | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchFavorites = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: { type?: FavoriteItemType; page?: number; page_size?: number } = {
        page: currentPage,
        page_size: 20,
      };
      if (typeFilter) {
        params.type = typeFilter;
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

  const handleTypeFilter = (type: FavoriteItemType | null) => {
    setTypeFilter(type);
    setCurrentPage(1);
  };

  const handleRemoveFavorite = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRemovingId(id);
    try {
      await remove_favorite(id);
      setFavorites((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRemovingId(null);
    }
  };

  const handleRowClick = (row: FavoriteResponse) => {
    switch (row.item_type) {
      case 'agent':
        navigate(`/agents/${row.item_id}`);
        break;
      case 'project':
        navigate(`/projects/${row.item_id}`);
        break;
      case 'chat':
        navigate(`/chats/${row.item_id}`);
        break;
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getBadgeColor = (type: FavoriteItemType): string => {
    switch (type) {
      case 'agent':
        return '#8B5CF6';
      case 'project':
        return '#3B82F6';
      case 'chat':
        return '#10B981';
      default:
        return 'var(--color-primary)';
    }
  };

  const columns: Column<FavoriteResponse>[] = [
    {
      key: 'item_name',
      header: 'Name',
      render: (_, row) => (
        <span style={{ color: 'var(--color-accent)', fontWeight: 500, cursor: 'pointer' }}>
          {row.item_name}
        </span>
      ),
    },
    {
      key: 'item_type',
      header: 'Type',
      render: (value) => (
        <span
          style={{
            display: 'inline-block',
            padding: 'var(--space-1) var(--space-2)',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: getBadgeColor(value as FavoriteItemType),
            color: 'var(--color-secondary)',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 500,
            textTransform: 'capitalize',
          }}
        >
          {value as string}
        </span>
      ),
    },
    {
      key: 'item_description',
      header: 'Description',
      render: (value) => (
        <span style={{ color: 'var(--color-primary)', fontSize: 'var(--font-size-md)' }}>
          {(value as string | null) || '—'}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Added',
      render: (value) => (
        <span style={{ color: 'var(--color-primary)', fontSize: 'var(--font-size-sm)' }}>
          {formatDate(value as string)}
        </span>
      ),
    },
    {
      key: 'id',
      header: '',
      render: (_, row) => (
        <button
          onClick={(e) => handleRemoveFavorite(row.id, e)}
          disabled={removingId === row.id}
          style={{
            padding: 'var(--space-1) var(--space-2)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-sm)',
            background: 'transparent',
            color: removingId === row.id ? 'var(--color-primary)' : 'var(--color-accent)',
            cursor: removingId === row.id ? 'not-allowed' : 'pointer',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 500,
            transition: 'background 0.2s',
          }}
          onMouseEnter={(e) => {
            if (removingId !== row.id) {
              e.currentTarget.style.background = 'var(--color-light)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
          }}
        >
          {removingId === row.id ? 'Removing…' : 'Remove'}
        </button>
      ),
    },
  ];

  return (
    <Layout>
      <main className="page-content" style={{ padding: 'var(--space-8) var(--space-6)', paddingTop: 'calc(72px + var(--space-6))' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 600, color: 'var(--color-accent)' }}>
            Favorites
          </h1>
          <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-primary)', marginTop: 'var(--space-1)' }}>
            Manage your bookmarked agents, projects, and chats
          </p>
        </div>

        <div
          className="type-tabs"
          style={{
            display: 'flex',
            gap: 'var(--space-2)',
            marginBottom: 'var(--space-4)',
            borderBottom: '1px solid var(--color-border)',
            paddingBottom: 'var(--space-3)',
          }}
        >
          <button
            onClick={() => handleTypeFilter(null)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              background: typeFilter === null ? 'var(--color-accent)' : 'transparent',
              color: typeFilter === null ? 'var(--color-secondary)' : 'var(--color-primary)',
              cursor: 'pointer',
              fontSize: 'var(--font-size-md)',
              fontWeight: 500,
              transition: 'background 0.2s, color 0.2s',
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
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                background: typeFilter === type ? 'var(--color-accent)' : 'transparent',
                color: typeFilter === type ? 'var(--color-secondary)' : 'var(--color-primary)',
                cursor: 'pointer',
                fontSize: 'var(--font-size-md)',
                fontWeight: 500,
                textTransform: 'capitalize',
                transition: 'background 0.2s, color 0.2s',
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
              borderRadius: '6px',
              color: '#DC2626',
              marginBottom: 'var(--space-4)',
            }}
          >
            {error}
          </div>
        )}

        {isLoading && (
          <div
            className="skeleton-container"
            style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="skeleton-row"
                style={{
                  height: '48px',
                  borderRadius: '4px',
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
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>
              No favorites yet
            </p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Bookmark agents, projects, and chats to quickly access them here.
            </p>
          </div>
        )}

        {!isLoading && favorites.length > 0 && (
          <div className="data-table-wrapper">
            <DataTable<FavoriteResponse>
              columns={columns}
              data={favorites}
              onRowClick={handleRowClick}
              sortable
              onSort={(field, order) => {
                const sorted = [...favorites].sort((a, b) => {
                  const aVal = a[field as keyof FavoriteResponse];
                  const bVal = b[field as keyof FavoriteResponse];
                  if (aVal === null || aVal === undefined) return 1;
                  if (bVal === null || bVal === undefined) return -1;
                  if (aVal < bVal) return order === 'asc' ? -1 : 1;
                  if (aVal > bVal) return order === 'asc' ? 1 : -1;
                  return 0;
                });
                setFavorites(sorted);
              }}
            />
          </div>
        )}

        {!isLoading && totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 'var(--space-2)',
              marginTop: 'var(--space-6)',
            }}
          >
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'transparent',
                color: currentPage === 1 ? 'var(--color-muted)' : 'var(--color-accent)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                fontSize: 'var(--font-size-sm)',
              }}
            >
              Previous
            </button>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-primary)' }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'transparent',
                color: currentPage === totalPages ? 'var(--color-muted)' : 'var(--color-accent)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                fontSize: 'var(--font-size-sm)',
              }}
            >
              Next
            </button>
          </div>
        )}
      </main>
    </Layout>
  );
}