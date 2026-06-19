import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_favorites, remove_favorite } from '../api-client';
import type { FavoriteResponse, FavoriteListResponse } from '../types';
import './FavoritesPage.css';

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
      const params: { type?: 'project' | 'chat' | 'agent'; page?: number; page_size?: number } = {
        page: currentPage,
        page_size: 20
      };
      if (typeFilter) {
        params.type = typeFilter as 'project' | 'chat' | 'agent';
      }
      const response: FavoriteListResponse = await get_favorites(params);
      setFavorites(response.items);
      setTotalPages(response.pagination?.total_pages || 0);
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

  const handleRemoveFavorite = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!window.confirm('Remove this item from favorites?')) return;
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

  const handleNavigate = (favorite: FavoriteResponse) => {
    const typeRoutes: Record<string, string> = {
      project: '/projects',
      chat: '/chats',
      agent: '/agents'
    };
    const basePath = typeRoutes[favorite.item_type] || '';
    if (basePath) {
      navigate(`${basePath}/${favorite.item_id}`);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getBadgeStyle = (type: string) => {
    const colors: Record<string, string> = {
      project: '#3B82F6',
      chat: '#10B981',
      agent: '#8B5CF6'
    };
    return {
      background: colors[type] || 'var(--color-muted)',
      color: '#FFFFFF'
    };
  };

  return (
    <Layout>
      <div className="favorites-page">
        <div className="page-header">
          <h1 className="page-title">Favorites</h1>
        </div>

        <div className="filter-bar">
          <label className="filter-label">
            Type:
            <select
              className="filter-select"
              value={typeFilter || ''}
              onChange={(e) => handleTypeFilter(e.target.value)}
            >
              <option value="">All Types</option>
              <option value="project">Project</option>
              <option value="chat">Chat</option>
              <option value="agent">Agent</option>
            </select>
          </label>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        {isLoading && (
          <div className="skeleton-container">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-row" />
            ))}
          </div>
        )}

        {!isLoading && favorites.length === 0 && (
          <div className="empty-state">
            <p className="empty-title">No favorites yet</p>
            <p className="empty-subtitle">
              Items you mark as favorites will appear here for quick access.
            </p>
          </div>
        )}

        {!isLoading && favorites.length > 0 && (
          <div className="data-table-wrapper">
            <table className="favorites-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Added</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {favorites.map((favorite) => (
                  <tr
                    key={favorite.id}
                    onClick={() => handleNavigate(favorite)}
                    className="favorite-row"
                  >
                    <td>
                      <span className="favorite-name">{favorite.item_name}</span>
                    </td>
                    <td>
                      <span className="type-badge" style={getBadgeStyle(favorite.item_type)}>
                        {favorite.item_type}
                      </span>
                    </td>
                    <td className="date-cell">{formatDate(favorite.created_at)}</td>
                    <td>
                      <button
                        className="remove-btn"
                        onClick={(e) => handleRemoveFavorite(e, favorite.id)}
                        disabled={removingId === favorite.id}
                      >
                        {removingId === favorite.id ? 'Removing...' : 'Remove'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!isLoading && totalPages > 1 && (
          <div className="pagination-bar">
            <button
              className="pagination-btn"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(p => p - 1)}
            >
              Previous
            </button>
            <span className="pagination-info">
              Page {currentPage} of {totalPages}
            </span>
            <button
              className="pagination-btn"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(p => p + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}