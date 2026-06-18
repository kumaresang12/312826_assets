import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable, { Column } from '../components/DataTable';
import { get_favorites, remove_favorite } from '../api-client';
import type { FavoriteResponse, FavoriteListParams, EntityType } from '../types';

const ENTITY_TYPE_TABS: (EntityType | null)[] = [null, 'agent', 'project', 'chat'];
const BADGE_COLORS: Record<EntityType, string> = {
  agent: '#8B5CF6',
  project: '#3B82F6',
  chat: '#10B981'
};

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [entityTypeFilter, setEntityTypeFilter] = useState<EntityType | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchFavorites = async (params: FavoriteListParams = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await get_favorites(params);
      setFavorites(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const params: FavoriteListParams = {};
    if (entityTypeFilter) {
      params.entity_type = entityTypeFilter;
    }
    fetchFavorites(params);
  }, [entityTypeFilter]);

  const handleTypeFilter = (type: EntityType | null) => {
    setEntityTypeFilter(type);
  };

  const handleRemove = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (removingId) return;
    setRemovingId(id);
    try {
      await remove_favorite(id);
      setFavorites(prev => prev.filter(f => f.id !== id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRemovingId(null);
    }
  };

  const navigateToItem = (row: FavoriteResponse) => {
    const typeMap: Record<EntityType, string> = {
      agent: '/marketplace',
      project: '/projects',
      chat: '/'
    };
    const basePath = typeMap[row.entity_type] || '/';
    navigate(`${basePath}/${row.entity_id}`);
  };

  const columns: Column<FavoriteResponse>[] = [
    {
      key: 'entity_name',
      header: 'Name',
      render: (value) => <span style={{ fontWeight: 500, color: 'var(--color-accent)' }}>{String(value)}</span>
    },
    {
      key: 'entity_type',
      header: 'Type',
      render: (value) => {
        const type = value as EntityType;
        return (
          <span style={{
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: '9999px',
            fontSize: '12px',
            fontWeight: 500,
            color: '#FFFFFF',
            background: BADGE_COLORS[type] || 'var(--color-primary)',
            textTransform: 'capitalize'
          }}>
            {type}
          </span>
        );
      }
    },
    {
      key: 'created_at',
      header: 'Added',
      render: (value) => {
        const date = new Date(String(value));
        return <span style={{ color: 'var(--color-primary)', fontSize: '14px' }}>{date.toLocaleDateString()}</span>;
      }
    },
    {
      key: 'id',
      header: '',
      render: (value, row) => (
        <button
          onClick={(e) => handleRemove(e, row.id)}
          disabled={removingId === row.id}
          style={{
            padding: 'var(--space-2) var(--space-3)',
            border: '1px solid var(--color-border)',
            borderRadius: '6px',
            background: removingId === row.id ? 'var(--color-muted)' : 'transparent',
            color: 'var(--color-error)',
            fontSize: '12px',
            fontWeight: 500,
            cursor: removingId === row.id ? 'not-allowed' : 'pointer',
            transition: 'background 0.15s ease'
          }}
        >
          {removingId === row.id ? 'Removing…' : 'Remove'}
        </button>
      )
    }
  ];

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{
            fontSize: '24px',
            fontWeight: 600,
            color: 'var(--color-accent)',
            marginBottom: 'var(--space-2)'
          }}>
            Favorites
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--color-primary)' }}>
            Your saved agents, projects, and chats
          </p>
        </div>
        <div className="filter-tabs" style={{
          display: 'flex',
          gap: 'var(--space-2)',
          marginBottom: 'var(--space-6)',
          borderBottom: '1px solid var(--color-border)',
          paddingBottom: 'var(--space-3)'
        }}>
          {ENTITY_TYPE_TABS.map((type) => (
            <button
              key={type || 'all'}
              onClick={() => handleTypeFilter(type)}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                border: 'none',
                borderRadius: '6px',
                background: entityTypeFilter === type ? 'var(--color-accent)' : 'transparent',
                color: entityTypeFilter === type ? 'var(--color-secondary)' : 'var(--color-primary)',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                textTransform: 'capitalize'
              }}
            >
              {type || 'All'}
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
              Start adding agents, projects, or chats to your favorites.
            </p>
          </div>
        )}
        {!isLoading && favorites.length > 0 && (
          <div className="data-table-wrapper" style={{
            background: 'var(--color-secondary)',
            borderRadius: '12px',
            border: '1px solid var(--color-border)',
            overflow: 'hidden'
          }}>
            <DataTable<FavoriteResponse>
              columns={columns}
              data={favorites}
              sortable={['entity_name', 'entity_type', 'created_at']}
              onRowClick={navigateToItem}
            />
          </div>
        )}
      </div>
    </Layout>
  );
}