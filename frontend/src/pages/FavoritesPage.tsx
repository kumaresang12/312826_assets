import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { FavoriteResponse, FavoriteType } from '../types';
import { FAVORITE_TYPE_OPTIONS } from '../types';
import { get_favorites, remove_favorite } from '../api-client';

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchFavorites = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: { type?: FavoriteType; page?: number; page_size?: number } = {
        page: currentPage,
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
  }, [typeFilter, currentPage]);

  const handleTypeFilter = (type: string | null) => {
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

  const handleItemClick = (row: FavoriteResponse) => {
    switch (row.item_type) {
      case 'agent':
        navigate(`/marketplace`);
        break;
      case 'chat':
        navigate(`/chat/${row.item_id}`);
        break;
      case 'project':
        navigate(`/projects/${row.item_id}`);
        break;
      default:
        break;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getBadgeStyle = (type: FavoriteType): React.CSSProperties => {
    const colors: Record<FavoriteType, string> = {
      agent: '#8B5CF6',
      chat: '#3B82F6',
      project: '#10B981'
    };
    return {
      display: 'inline-block',
      padding: 'var(--space-1) var(--space-2)',
      borderRadius: 'var(--radius-sm)',
      backgroundColor: colors[type] + '20',
      color: colors[type],
      fontSize: 'var(--font-size-sm)',
      fontWeight: 500,
      textTransform: 'capitalize'
    };
  };

  const columns: Column<FavoriteResponse>[] = [
    {
      key: 'item_name',
      header: 'Name',
      render: (value) => (
        <span style={{ color: 'var(--color-accent)', fontWeight: 500, cursor: 'pointer' }}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'item_type',
      header: 'Type',
      render: (value) => (
        <span style={getBadgeStyle(value as FavoriteType)}>{String(value)}</span>
      )
    },
    {
      key: 'created_at',
      header: 'Added',
      render: (value) => (
        <span style={{ color: 'var(--color-primary)', fontSize: 'var(--font-size-md)' }}>
          {formatDate(String(value))}
        </span>
      )
    },
    {
      key: 'id',
      header: '',
      render: (value, row) => (
        <button
          onClick={(e) => handleRemoveFavorite(row.id, e)}
          disabled={removingId === row.id}
          style={{
            background: 'transparent',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-sm)',
            padding: 'var(--space-1) var(--space-2)',
            cursor: removingId === row.id ? 'not-allowed' : 'pointer',
            color: 'var(--color-primary)',
            fontSize: 'var(--font-size-sm)',
            opacity: removingId === row.id ? 0.5 : 1
          }}
        >
          {removingId === row.id ? 'Removing...' : 'Remove'}
        </button>
      )
    }
  ];

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{
            fontSize: 'var(--font-size-2xl)',
            fontWeight: 'var(--font-weight-semibold)',
            color: 'var(--color-accent)',
            margin: 0
          }}>
            Favorites
          </h1>
          <p style={{
            fontSize: 'var(--font-size-md)',
            color: 'var(--color-primary)',
            marginTop: 'var(--space-2)'
          }}>
            Your bookmarked agents, chats, and projects
          </p>
        </div>
        <div className="tab-filter" style={{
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
              background: typeFilter === null ? 'var(--color-warning)' : 'transparent',
              color: typeFilter === null ? 'var(--color-secondary)' : 'var(--color-primary)',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              fontSize: 'var(--font-size-md)',
              fontWeight: 500,
              transition: 'all 0.2s ease'
            }}
          >
            All
          </button>
          {FAVORITE_TYPE_OPTIONS.map((type) => (
            <button
              key={type}
              onClick={() => handleTypeFilter(type)}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                border: 'none',
                background: typeFilter === type ? 'var(--color-warning)' : 'transparent',
                color: typeFilter === type ? 'var(--color-secondary)' : 'var(--color-primary)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                fontSize: 'var(--font-size-md)',
                fontWeight: 500,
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
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No favorites yet</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Bookmark your favorite agents, chats, and projects to see them here.
            </p>
          </div>
        )}
        {!isLoading && favorites.length > 0 && (
          <div className="data-table-wrapper">
            <DataTable<FavoriteResponse>
              columns={columns}
              data={favorites}
              onRowClick={handleItemClick}
            />
          </div>
        )}
        {!isLoading && totalPages > 1 && (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 'var(--space-2)',
            marginTop: 'var(--space-6)'
          }}>
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-secondary)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.5 : 1,
                color: 'var(--color-accent)',
                fontSize: 'var(--font-size-md)'
              }}
            >
              Previous
            </button>
            <span style={{ color: 'var(--color-primary)', fontSize: 'var(--font-size-md)' }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-secondary)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.5 : 1,
                color: 'var(--color-accent)',
                fontSize: 'var(--font-size-md)'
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