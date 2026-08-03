import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_favorites, create_favorite, delete_favorite } from '../api-client';
import type { FavoriteResponse, FavoriteRequest, Currency } from '../types';
import { CURRENCY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState<FavoriteRequest>({
    from_currency: 'USD',
    to_currency: 'EUR',
    nickname: ''
  });

  const loadFavorites = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_favorites();
      setFavorites(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      const newFavorite = await create_favorite(form);
      setFavorites([...favorites, newFavorite]);
      setShowCreateModal(false);
      setForm({ from_currency: 'USD', to_currency: 'EUR', nickname: '' });
      setToast('Favorite added successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this favorite?')) return;
    
    try {
      await delete_favorite(id);
      setFavorites(favorites.filter(f => f.id !== id));
      setToast('Favorite removed');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleQuickConvert = (favorite: FavoriteResponse) => {
    navigate(`/?from=${favorite.from_currency}&to=${favorite.to_currency}`);
  };

  useEffect(() => {
    loadFavorites();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const columns: Column<FavoriteResponse>[] = [
    {
      key: 'from_currency',
      header: 'From Currency',
    },
    {
      key: 'to_currency',
      header: 'To Currency',
    },
    {
      key: 'nickname',
      header: 'Nickname',
      render: (value) => value || '-'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button
            type="button"
            className="button button-primary"
            onClick={() => handleQuickConvert(row)}
          >
            Convert
          </button>
          <button
            type="button"
            className="icon-button danger"
            onClick={() => handleDelete(row.id)}
          >
            🗑
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Favorite Currency Pairs</h1>
        <p className="page-description">Manage your favorite currency conversion pairs</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">My Favorites</h2>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + Add Favorite
            </button>
          </div>
        </div>
        
        <div className="card-content">
          <DataTable
            data={favorites}
            columns={columns}
            loading={loading}
            emptyMessage="No favorite currency pairs found. Add some to get started!"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Favorite Currency Pair</h2>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            
            <div className="form-group">
              <label className="form-label">From Currency *</label>
              <select
                className="form-select"
                value={form.from_currency}
                onChange={(e) => setForm({
                  ...form,
                  from_currency: e.target.value as Currency
                })}
              >
                {CURRENCY_OPTIONS.map(currency => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">To Currency *</label>
              <select
                className="form-select"
                value={form.to_currency}
                onChange={(e) => setForm({
                  ...form,
                  to_currency: e.target.value as Currency
                })}
              >
                {CURRENCY_OPTIONS.map(currency => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Nickname</label>
              <input
                type="text"
                className="form-input"
                value={form.nickname || ''}
                onChange={(e) => setForm({
                  ...form,
                  nickname: e.target.value
                })}
                maxLength={100}
                placeholder="Optional nickname for this pair"
              />
            </div>
            
            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={handleCreate}
              >
                Save Favorite
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default FavoritesPage;