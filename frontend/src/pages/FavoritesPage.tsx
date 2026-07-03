import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_favorites, remove_project_from_favorites } from '../api-client';
import type { FavoriteResponse, FavoriteListParams } from '../types';
export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const loadFavorites = useCallback(async (params: FavoriteListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_favorites(params);
      setFavorites(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadFavorites({ page: 1, page_size: 20 });
  }, [loadFavorites]);
  const handleRemoveFavorite = async (projectId: string) => {
    setRemovingId(projectId);
    try {
      await remove_project_from_favorites(projectId);
      setFavorites(prev => prev.filter(f => f.project_id !== projectId));
      setToast('Project removed from favorites');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRemovingId(null);
    }
  };
  const handlePageChange = (page: number) => {
    loadFavorites({ page, page_size: pagination.page_size });
  };
  const handlePageSizeChange = (pageSize: number) => {
    loadFavorites({ page: 1, page_size: pageSize });
  };
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const getStatusClass = (status?: string) => {
    switch (status) {
      case 'Active': return 'status-active';
      case 'Completed': return 'status-completed';
      case 'On Hold': return 'status-on-hold';
      case 'Cancelled': return 'status-cancelled';
      default: return '';
    }
  };
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Favorites</h1>
        <p className="page-subtitle">Your favorited projects for quick access</p>
      </div>
      <div className="data-table-container">
        <table className="data-table">
          <thead className="data-table-header">
            <tr>
              <th className="col-project-name">Project Name</th>
              <th className="col-client-name">Client</th>
              <th className="col-project-status">Status</th>
              <th className="col-added-date">Added</th>
              <th className="col-actions">Actions</th>
            </tr>
          </thead>
          <tbody className="data-table-body">
            {loading ? (
              [1, 2, 3, 4, 5].map((i) => (
                <tr key={i}>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '70%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '60%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 24, width: 80 }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '50%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 32, width: 32 }} /></td>
                </tr>
              ))
            ) : error ? (
              <tr>
                <td colSpan={5} className="error-state">Error loading favorites: {error}</td>
              </tr>
            ) : favorites.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--color-primary)' }}>
                  No favorites yet. Star a project to add it here.
                </td>
              </tr>
            ) : (
              favorites.map((fav) => (
                <tr key={fav.id}>
                  <td className="cell-project-name">{fav.project_name}</td>
                  <td className="cell-client-name">{fav.client_name}</td>
                  <td>
                    {fav.project_status && (
                      <span className={`status-badge ${getStatusClass(fav.project_status)}`}>
                        {fav.project_status}
                      </span>
                    )}
                  </td>
                  <td className="cell-date">
                    {new Date(fav.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td>
                    <button
                      className="action-btn remove-btn"
                      onClick={() => handleRemoveFavorite(fav.project_id)}
                      disabled={removingId === fav.project_id}
                      title="Remove from favorites"
                    >
                      {removingId === fav.project_id ? (
                        <span className="btn-loading">...</span>
                      ) : (
                        <img src={`${BASE}/icons/svg-star-filled.svg`} alt="remove" style={{ width: 18, height: 18 }} />
                      )}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {!loading && !error && favorites.length > 0 && (
        <div className="pagination-container">
          <div className="pagination-info">
            <span className="pagination-text">Showing {startItem}–{endItem} of {pagination.total_items} favorites</span>
            <div className="pagination-per-page">
              <span className="pagination-text">Results per page</span>
              <select
                className="pagination-select"
                value={pagination.page_size}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          <div className="pagination-controls">
            <button
              className="pagination-btn"
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}
            >
              <img src={`${BASE}/icons/svg-19.svg`} alt="prev" />
            </button>
            {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                className={`pagination-btn page ${pagination.page === page ? 'active' : ''}`}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </button>
            ))}
            <button
              className="pagination-btn"
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={pagination.page >= pagination.total_pages}
            >
              <img src={`${BASE}/icons/svg-20.svg`} alt="next" />
            </button>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}