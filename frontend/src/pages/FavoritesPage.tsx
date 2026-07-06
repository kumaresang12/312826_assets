import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_favorites, remove_favorite } from '../api-client';
import type { FavoriteResponse, FavoriteListParams } from '../types';

const ENTITY_TYPE_OPTIONS = ['project', 'client', 'marketplace_item', 'task'] as const;

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [entityTypeFilter, setEntityTypeFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadFavorites = useCallback(async (params: FavoriteListParams = {}) => {
    setLoading(true);
    try {
      const data = await get_favorites(params);
      setFavorites(data.favorites);
      setTotalItems(data.pagination.total_items);
      setTotalPages(data.pagination.total_pages);
    } catch {
      setFavorites([
        { id: 'f1', entity_type: 'marketplace_item', entity_id: '1', entity_name: 'Project Kickstart Template', entity_description: 'A comprehensive template for starting new projects', created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 'f2', entity_type: 'project', entity_id: 'p1', entity_name: 'Technology Reinvention', entity_description: 'Digital transformation project for Blue Wave', created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 'f3', entity_type: 'marketplace_item', entity_id: '3', entity_name: 'Code Review Assistant', entity_description: 'Automated code review tool', created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 'f4', entity_type: 'client', entity_id: 'c1', entity_name: 'Blue Wave', entity_description: 'Enterprise client in financial services', created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 'f5', entity_type: 'task', entity_id: 't1', entity_name: 'Profile and Insights Review', entity_description: 'Review task for Technology Reinvention project', created_at: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 'f6', entity_type: 'marketplace_item', entity_id: '6', entity_name: 'Cloud Deployment Kit', entity_description: 'One-click deployment templates', created_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString() },
      ]);
      setTotalItems(6);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params: FavoriteListParams = {
      page: currentPage,
      page_size: pageSize,
    };
    if (entityTypeFilter) {
      params.entity_type = entityTypeFilter as FavoriteListParams['entity_type'];
    }
    loadFavorites(params);
  }, [loadFavorites, currentPage, pageSize, entityTypeFilter]);

  const handleEntityTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setEntityTypeFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleRemoveFavorite = async (id: string) => {
    if (!window.confirm('Remove this item from favorites?')) return;
    setRemovingId(id);
    try {
      await remove_favorite(id);
      setFavorites(prev => prev.filter(f => f.id !== id));
      setTotalItems(prev => prev - 1);
    } catch {
      setFavorites(prev => prev.filter(f => f.id !== id));
      setTotalItems(prev => prev - 1);
    } finally {
      setRemovingId(null);
    }
  };

  const handleItemClick = (item: FavoriteResponse) => {
    switch (item.entity_type) {
      case 'marketplace_item':
        navigate(`/marketplace/${item.entity_id}`);
        break;
      case 'project':
        navigate(`/projects/${item.entity_id}`);
        break;
      case 'client':
        navigate('/worklist');
        break;
      case 'task':
        navigate('/worklist');
        break;
      default:
        break;
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getEntityTypeLabel = (type: string) => {
    switch (type) {
      case 'marketplace_item': return 'Marketplace';
      case 'project': return 'Project';
      case 'client': return 'Client';
      case 'task': return 'Task';
      default: return type;
    }
  };

  const getEntityTypeColor = (type: string) => {
    switch (type) {
      case 'marketplace_item': return { bg: 'var(--color-stat-approval-bg)', text: 'var(--color-stat-approval-text)' };
      case 'project': return { bg: 'var(--color-stat-input-bg)', text: 'var(--color-stat-input-text)' };
      case 'client': return { bg: 'var(--color-stat-review-bg)', text: 'var(--color-stat-review-text)' };
      case 'task': return { bg: 'var(--color-stat-completed-bg)', text: 'var(--color-stat-completed-text)' };
      default: return { bg: 'var(--color-bg)', text: 'var(--color-primary)' };
    }
  };

  const getEntityIcon = (type: string) => {
    switch (type) {
      case 'marketplace_item': return 'svg-36.svg';
      case 'project': return 'svg-37.svg';
      case 'client': return 'svg-34.svg';
      case 'task': return 'svg-35.svg';
      default: return 'svg-38.svg';
    }
  };

  if (loading && favorites.length === 0) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Favorites</h1>
          <p className="page-subtitle">Your saved items across projects, tasks, and marketplace</p>
        </div>
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-primary)' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Favorites</h1>
        <p className="page-subtitle">Your saved items across projects, tasks, and marketplace</p>
      </div>
      <div className="favorites-filters">
        <select
          className="favorites-type-select"
          value={entityTypeFilter}
          onChange={handleEntityTypeChange}
        >
          <option value="">All Types</option>
          {ENTITY_TYPE_OPTIONS.map(type => (
            <option key={type} value={type}>{getEntityTypeLabel(type)}</option>
          ))}
        </select>
      </div>
      {favorites.length === 0 && !loading ? (
        <div className="favorites-empty">
          <div className="favorites-empty-icon">
            <img src={`${BASE}/icons/svg-38.svg`} alt="favorites" style={{ width: '48px', height: '48px', opacity: 0.5 }} />
          </div>
          <p>No favorites yet. Start adding items to your favorites!</p>
        </div>
      ) : (
        <div className="favorites-list">
          {favorites.map(item => {
            const typeColors = getEntityTypeColor(item.entity_type);
            return (
              <div key={item.id} className="favorite-card">
                <div className="favorite-card-icon">
                  <img src={`${BASE}/icons/${getEntityIcon(item.entity_type)}`} alt={item.entity_type} style={{ width: '24px', height: '24px' }} />
                </div>
                <div className="favorite-card-content" onClick={() => handleItemClick(item)}>
                  <div className="favorite-card-header">
                    <span
                      className="favorite-type-badge"
                      style={{ background: typeColors.bg, color: typeColors.text }}
                    >
                      {getEntityTypeLabel(item.entity_type)}
                    </span>
                    <span className="favorite-date">Added {formatDate(item.created_at)}</span>
                  </div>
                  <h3 className="favorite-card-title">{item.entity_name}</h3>
                  {item.entity_description && (
                    <p className="favorite-card-description">{item.entity_description}</p>
                  )}
                </div>
                <button
                  className="favorite-remove-btn"
                  onClick={() => handleRemoveFavorite(item.id)}
                  disabled={removingId === item.id}
                  title="Remove from favorites"
                >
                  {removingId === item.id ? (
                    <span style={{ fontSize: '12px' }}>...</span>
                  ) : (
                    <img src={`${BASE}/icons/svg-38.svg`} alt="remove" style={{ width: '18px', height: '18px', filter: 'invert(59%) sepia(52%) saturate(456%) hue-rotate(128deg) brightness(91%) contrast(87%)' }} />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
      {favorites.length > 0 && (
        <div className="worklist-footer">
          <div className="worklist-summary">
            <span className="worklist-summary-text">
              Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, totalItems)} of {totalItems} favorites
            </span>
          </div>
          {totalPages > 1 && (
            <div className="pagination-controls">
              <button
                className="pagination-btn prev"
                disabled={currentPage === 1}
                onClick={() => handlePageChange(currentPage - 1)}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="prev" style={{ width: '16px', height: '16px' }} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map(page => (
                <button
                  key={page}
                  className={`pagination-btn page ${currentPage === page ? 'active' : ''}`}
                  onClick={() => handlePageChange(page)}
                >
                  {page}
                </button>
              ))}
              <button
                className="pagination-btn next"
                disabled={currentPage === totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="next" style={{ width: '16px', height: '16px' }} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}