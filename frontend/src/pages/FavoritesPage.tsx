import { useState, useEffect } from 'react';
import { get_favorites, create_favorite, update_favorite, delete_favorite, get_currencies, get_latest_rates } from '../api-client';
import { useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { FavoriteResponse, FavoriteRequest, UpdateFavoriteRequest, CurrencyResponse } from '../types';

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [currentRates, setCurrentRates] = useState<Record<string, number>>({});
  const [showModal, setShowModal] = useState(false);
  const [editingFavorite, setEditingFavorite] = useState<FavoriteResponse | null>(null);
  const [form, setForm] = useState<FavoriteRequest>({
    from_currency: 'USD',
    to_currency: 'EUR',
    nickname: ''
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    await Promise.all([loadFavorites(), loadCurrencies()]);
  };

  const loadFavorites = async () => {
    setLoading(true);
    try {
      const data = await get_favorites();
      setFavorites(data);
      await loadRatesForFavorites(data);
    } catch (error) {
      showToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCurrencies = async () => {
    try {
      const data = await get_currencies();
      setCurrencies(data);
      if (data.length > 0 && !form.from_currency) {
        setForm(prev => ({
          ...prev,
          from_currency: data[0].code,
          to_currency: data[1]?.code || data[0].code
        }));
      }
    } catch (error) {
      showToast((error as Error).message);
    }
  };

  const loadRatesForFavorites = async (favs: FavoriteResponse[]) => {
    const rates: Record<string, number> = {};
    const baseCurrencies = [...new Set(favs.map(f => f.from_currency))];

    for (const base of baseCurrencies) {
      try {
        const symbols = favs
          .filter(f => f.from_currency === base)
          .map(f => f.to_currency)
          .join(',');
        const rateData = await get_latest_rates(base, symbols);
        Object.entries(rateData.rates).forEach(([currency, rate]) => {
          rates[`${base}_${currency}`] = rate;
        });
      } catch (error) {
        console.error(`Failed to load rates for ${base}:`, error);
      }
    }
    setCurrentRates(rates);
  };

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 5000);
  };

  const openCreateModal = () => {
    setEditingFavorite(null);
    setForm({
      from_currency: currencies[0]?.code || 'USD',
      to_currency: currencies[1]?.code || 'EUR',
      nickname: ''
    });
    setShowModal(true);
  };

  const openEditModal = (favorite: FavoriteResponse) => {
    setEditingFavorite(favorite);
    setForm({
      from_currency: favorite.from_currency,
      to_currency: favorite.to_currency,
      nickname: favorite.nickname || ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingFavorite(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data: FavoriteRequest | UpdateFavoriteRequest = {
        from_currency: form.from_currency,
        to_currency: form.to_currency,
        nickname: form.nickname || null
      };

      if (editingFavorite) {
        await update_favorite(editingFavorite.id, data as UpdateFavoriteRequest);
        showToast('Favorite updated successfully');
      } else {
        await create_favorite(data as FavoriteRequest);
        showToast('Favorite added successfully');
      }

      closeModal();
      await loadFavorites();
    } catch (error) {
      showToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this favorite?')) return;

    setDeleting(id);
    try {
      await delete_favorite(id);
      await loadFavorites();
      showToast('Favorite removed successfully');
    } catch (error) {
      showToast((error as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleQuickConvert = (favorite: FavoriteResponse) => {
    navigate(`/converter?from=${favorite.from_currency}&to=${favorite.to_currency}`);
  };

  const refreshRates = async () => {
    setRefreshing(true);
    try {
      await loadRatesForFavorites(favorites);
      showToast('Rates refreshed successfully');
    } catch (error) {
      showToast((error as Error).message);
    } finally {
      setRefreshing(false);
    }
  };

  const getCurrentRate = (favorite: FavoriteResponse) => {
    const rateKey = `${favorite.from_currency}_${favorite.to_currency}`;
    const rate = currentRates[rateKey];
    return rate ? rate.toFixed(6) : 'Loading...';
  };

  const columns = [
    {
      key: 'from_currency' as keyof FavoriteResponse,
      header: 'Currency Pair',
      render: (value: FavoriteResponse[keyof FavoriteResponse], row: FavoriteResponse) =>
        `${row.from_currency} → ${row.to_currency}`
    },
    {
      key: 'nickname' as keyof FavoriteResponse,
      header: 'Nickname',
      render: (value: FavoriteResponse[keyof FavoriteResponse]) =>
        (value as string) || '-'
    },
    {
      key: 'created_at' as keyof FavoriteResponse,
      header: 'Date Added',
      render: (value: FavoriteResponse[keyof FavoriteResponse]) =>
        new Date(value as string).toLocaleDateString()
    },
    {
      key: 'from_currency' as keyof FavoriteResponse,
      header: 'Current Rate',
      render: (value: FavoriteResponse[keyof FavoriteResponse], row: FavoriteResponse) =>
        getCurrentRate(row)
    },
    {
      key: 'id' as keyof FavoriteResponse,
      header: 'Actions',
      render: (value: FavoriteResponse[keyof FavoriteResponse], row: FavoriteResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary"
            onClick={() => openEditModal(row)}
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            ✏️ Edit
          </button>
          <button
            className="btn btn-primary"
            onClick={() => handleQuickConvert(row)}
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            💱 Convert
          </button>
          <button
            className="btn btn-danger"
            onClick={() => handleDelete(row.id)}
            disabled={deleting === row.id}
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            {deleting === row.id ? 'Removing...' : '🗑️ Remove'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">Favorite Currency Pairs</h2>
        <p className="page-subtitle">Manage your favorite currency conversions</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Your Favorites</h3>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              className="btn btn-secondary"
              onClick={refreshRates}
              disabled={refreshing}
            >
              {refreshing ? 'Refreshing...' : '🔄 Refresh Rates'}
            </button>
            <button className="btn btn-primary" onClick={openCreateModal}>
              ⭐ Add Favorite
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading favorites...</div>
        ) : (
          <DataTable data={favorites} columns={columns} />
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingFavorite ? 'Edit Favorite' : 'Add Favorite'}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">From Currency</label>
                <select
                  className="form-select"
                  value={form.from_currency}
                  onChange={(e) => setForm(prev => ({ ...prev, from_currency: e.target.value }))}
                  required
                >
                  {currencies.map(currency => (
                    <option key={currency.code} value={currency.code}>
                      {currency.code} - {currency.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">To Currency</label>
                <select
                  className="form-select"
                  value={form.to_currency}
                  onChange={(e) => setForm(prev => ({ ...prev, to_currency: e.target.value }))}
                  required
                >
                  {currencies.map(currency => (
                    <option key={currency.code} value={currency.code}>
                      {currency.code} - {currency.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Nickname (optional)</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.nickname || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, nickname: e.target.value }))}
                  maxLength={50}
                  placeholder="e.g., USD to EUR for travel"
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingFavorite ? 'Update' : 'Add'} Favorite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
        </div>
      )}
    </div>
  );
}