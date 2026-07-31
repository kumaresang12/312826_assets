import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_favorites, create_favorite, delete_favorite } from '../api-client';
import type { FavoriteResponse, FavoriteCreateRequest } from '../types';
import { CURRENCY_OPTIONS, type CurrencyCode } from '../types';
export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<FavoriteCreateRequest>({ source_currency: 'USD', target_currency: 'EUR' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    loadFavorites();
  }, []);
  const loadFavorites = async () => {
    setLoading(true);
    try {
      const data = await list_favorites();
      setFavorites(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    if (form.source_currency === form.target_currency) {
      showToast('Source and target currencies must be different', 'error');
      return;
    }
    setSaving(true);
    try {
      await create_favorite(form);
      await loadFavorites();
      setShowModal(false);
      setForm({ source_currency: 'USD', target_currency: 'EUR' });
      showToast('Favorite added!', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this favorite?')) return;
    try {
      await delete_favorite(id);
      setFavorites(favorites.filter(f => f.id !== id));
      showToast('Favorite removed', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUse = (fav: FavoriteResponse) => {
    navigate(`/?source=${fav.source_currency}&target=${fav.target_currency}`);
  };
  const getCurrencyClass = (code: string) => code.toLowerCase();
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Favorite Pairs</h1>
        <p className="page-subtitle">Quick access to your frequently used currency pairs</p>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Your Favorites</h3>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Add Favorite
          </button>
        </div>
        {loading && (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="loading-spinner" />
          </div>
        )}
        {!loading && favorites.length === 0 && (
          <div className="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
            <h3>No favorites yet</h3>
            <p>Add your frequent currency pairs for quick access!</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Your First Favorite</button>
          </div>
        )}
        {!loading && favorites.length > 0 && (
          <div className="favorites-grid">
            {favorites.map(fav => (
              <div key={fav.id} className="favorite-card">
                <div className="favorite-card-header">
                  <div className="favorite-pair">
                    <span className={`currency-pill ${getCurrencyClass(fav.source_currency)}`}>{fav.source_currency}</span>
                    <span className="favorite-arrow">→</span>
                    <span className={`currency-pill ${getCurrencyClass(fav.target_currency)}`}>{fav.target_currency}</span>
                  </div>
                  <button
                    className="btn btn-icon btn-secondary favorite-delete"
                    onClick={() => handleDelete(fav.id)}
                    title="Remove favorite"
                  >
                    ×
                  </button>
                </div>
                {fav.label && <div className="favorite-label">{fav.label}</div>}
                <div className="time-ago" style={{ marginTop: '0.5rem' }}>Added {formatDate(fav.created_at)}</div>
                <button className="btn btn-sm btn-primary" style={{ marginTop: '0.75rem', width: '100%' }} onClick={() => handleUse(fav)}>
                  Use This Pair
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Favorite Pair</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">From Currency *</label>
                <select
                  className="form-select"
                  value={form.source_currency}
                  onChange={(e) => setForm({ ...form, source_currency: e.target.value as CurrencyCode })}
                >
                  {CURRENCY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">To Currency *</label>
                <select
                  className="form-select"
                  value={form.target_currency}
                  onChange={(e) => setForm({ ...form, target_currency: e.target.value as CurrencyCode })}
                >
                  {CURRENCY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Label (optional)</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.label || ''}
                  onChange={(e) => setForm({ ...form, label: e.target.value || undefined })}
                  placeholder="e.g., Travel Expenses"
                  maxLength={50}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Adding...' : 'Add Favorite'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}