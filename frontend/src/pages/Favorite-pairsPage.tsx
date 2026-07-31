import { useState, useEffect } from 'react';
import { get_favorite_pairs, create_favorite_pair, delete_favorite_pair, get_currencies } from '../api-client';
import type { FavoritePairResponse, FavoritePairCreateRequest, CurrencyResponse } from '../types';
export default function FavoritePairsPage() {
  const [favorites, setFavorites] = useState<FavoritePairResponse[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<FavoritePairCreateRequest>({ from_currency: 'USD', to_currency: 'EUR' });
  const [adding, setAdding] = useState(false);
  const loadData = async () => {
    setLoading(true);
    try {
      const [favData, currData] = await Promise.all([
        get_favorite_pairs(),
        get_currencies({ is_active: true })
      ]);
      setFavorites(favData.items);
      setCurrencies(currData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  const handleAdd = async () => {
    if (form.from_currency === form.to_currency) {
      setToast('Currencies must be different');
      return;
    }
    setAdding(true);
    try {
      const newFav = await create_favorite_pair(form);
      setFavorites([...favorites, newFav]);
      setShowAdd(false);
      setToast('Favorite pair added');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setAdding(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this favorite pair?')) return;
    try {
      await delete_favorite_pair(id);
      setFavorites(favorites.filter((f) => f.id !== id));
      setToast('Favorite pair removed');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getCurrency = (code: string) => currencies.find((c) => c.code === code);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
        <span className="loading-spinner" />
      </div>
    );
  }
  return (
    <div>
      <div className="header-bar">
        <h1 className="page-title">Favorite Pairs</h1>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Add</button>
      </div>
      {error && <div className="warning-banner warning-critical">{error}</div>}
      {favorites.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">⭐</div>
          <p className="empty-text">No favorite pairs yet. Add your frequently used pairs!</p>
        </div>
      )}
      {favorites.map((fav) => {
        const fromC = getCurrency(fav.from_currency);
        const toC = getCurrency(fav.to_currency);
        return (
          <div key={fav.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '24px' }}>{fromC?.flag_emoji}</span>
            <span style={{ fontWeight: 600 }}>{fav.from_currency}</span>
            <span style={{ color: 'var(--color-text-muted)' }}>→</span>
            <span style={{ fontSize: '24px' }}>{toC?.flag_emoji}</span>
            <span style={{ fontWeight: 600 }}>{fav.to_currency}</span>
            <div style={{ flex: 1 }} />
            <button className="delete-btn" onClick={() => handleDelete(fav.id)}>🗑️</button>
          </div>
        );
      })}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Favorite Pair</span>
              <button className="modal-close" onClick={() => setShowAdd(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">From Currency</label>
                <select
                  className="form-select"
                  value={form.from_currency}
                  onChange={(e) => setForm({ ...form, from_currency: e.target.value })}
                >
                  {currencies.map((c) => (
                    <option key={c.id} value={c.code}>{c.flag_emoji} {c.code} - {c.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">To Currency</label>
                <select
                  className="form-select"
                  value={form.to_currency}
                  onChange={(e) => setForm({ ...form, to_currency: e.target.value })}
                >
                  {currencies.map((c) => (
                    <option key={c.id} value={c.code}>{c.flag_emoji} {c.code} - {c.name}</option>
                  ))}
                </select>
              </div>
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleAdd} disabled={adding}>
                {adding ? <span className="loading-spinner" /> : 'Add Favorite'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}