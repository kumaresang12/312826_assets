import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, list_favorites, remove_favorite } from '../api-client';
import type { FavoriteListResponse, FavoriteListParams, FavoriteEntityType } from '../types';
import { FAVORITE_ENTITY_TYPE_OPTIONS } from '../types';

const ENTITY_TYPE_LABELS: Record<FavoriteEntityType, string> = {
  project: 'Project',
  client: 'Client',
  solution: 'Solution'
};

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [selectedType, setSelectedType] = useState<FavoriteEntityType | ''>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: FavoriteListParams = {
        page,
        page_size: pageSize
      };
      if (selectedType) params.entity_type = selectedType;
      const data = await list_favorites(params);
      setFavorites(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [selectedType, page, pageSize]);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleNavigateToEntity = (entityType: FavoriteEntityType, entityId: string) => {
    if (entityType === 'project') {
      navigate(`/projects/${entityId}`);
    } else if (entityType === 'client') {
      navigate(`/clients/${entityId}`);
    } else if (entityType === 'solution') {
      navigate(`/marketplace/${entityId}`);
    }
  };

  const handleRemoveFavorite = async (e: React.MouseEvent, favoriteId: string) => {
    e.stopPropagation();
    if (!window.confirm('Remove this item from favorites?')) return;
    setRemovingId(favoriteId);
    try {
      await remove_favorite(favoriteId);
      setToast({ message: 'Removed from favorites', type: 'success' });
      loadFavorites();
    } catch (err) {
      setToast({ message: (err as Error).message, type: 'error' });
    } finally {
      setRemovingId(null);
    }
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString();
  };

  const totalPages = favorites?.pagination.total_pages || 1;
  const totalItems = favorites?.pagination.total_items || 0;
  const startItem = totalItems > 0 ? (page - 1) * pageSize + 1 : 0;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="favorites-page">
      <div className="favorites-header-section">
        <h1 className="favorites-title">Favorites</h1>
        <p className="favorites-subtitle">Your saved projects, clients, and solutions</p>
      </div>
      <div className="favorites-toolbar">
        <div className="favorites-filter-select-wrapper">
          <select
            className="favorites-filter-select"
            value={selectedType}
            onChange={(e) => { setSelectedType(e.target.value as FavoriteEntityType | ''); setPage(1); }}
          >
            <option value="">All Types</option>
            {FAVORITE_ENTITY_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{ENTITY_TYPE_LABELS[type]}</option>
            ))}
          </select>
          <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="favorites-filter-select-icon" />
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading-spinner"><span className="loading-text">Loading...</span></div>
      ) : favorites?.data && favorites.data.length > 0 ? (
        <>
          <div className="favorites-grid">
            {favorites.data.map(fav => (
              <div 
                className="favorites-card" 
                key={fav.id}
                onClick={() => handleNavigateToEntity(fav.entity_type, fav.entity_id)}
              >
                <div className="favorites-card-icon">
                  {fav.entity_type === 'project' && (
                    <img src={`${BASE}/icons/svg-85.svg`} alt="Project" className="favorites-card-img" />
                  )}
                  {fav.entity_type === 'client' && (
                    <img src={`${BASE}/icons/svg-37.svg`} alt="Client" className="favorites-card-img" />
                  )}
                  {fav.entity_type === 'solution' && (
                    <img src={`${BASE}/icons/svg-36.svg`} alt="Solution" className="favorites-card-img" />
                  )}
                </div>
                <div className="favorites-card-content">
                  <h3 className="favorites-card-title">{fav.entity_name}</h3>
                  <div className="favorites-card-footer">
                    <span className="favorites-card-type">{ENTITY_TYPE_LABELS[fav.entity_type]}</span>
                    <span className="favorites-card-date">Added {formatDate(fav.created_at)}</span>
                  </div>
                </div>
                <button 
                  className="favorites-card-bookmark"
                  type="button"
                  onClick={(e) => handleRemoveFavorite(e, fav.id)}
                  disabled={removingId === fav.id}
                  title="Remove from favorites"
                >
                  <img src={`${BASE}/icons/svg-38.svg`} alt="Bookmarked" style={{ width: 20, height: 20 }} />
                </button>
              </div>
            ))}
          </div>
          <div className="favorites-pagination">
            <div className="favorites-pagination-info">
              <span className="favorites-pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
              <div className="favorites-page-size">
                <span className="favorites-page-size-label">Results per page</span>
                <div className="favorites-page-size-select-wrapper">
                  <select
                    className="favorites-page-size-select"
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                  <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="favorites-page-size-icon" />
                </div>
              </div>
            </div>
            <div className="favorites-pagination-controls">
              <button
                className="favorites-pagination-btn prev"
                type="button"
                disabled={page === 1}
                onClick={() => setPage(prev => Math.max(1, prev - 1))}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="Prev" style={{ width: 16, height: 16 }} />
              </button>
              {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  className={`favorites-pagination-btn num ${page === p ? 'active' : ''}`}
                  type="button"
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
              <button
                className="favorites-pagination-btn next"
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="Next" style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="empty-state">No favorites found. Start adding items to your favorites!</div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}