import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_favorites, delete_favorite, create_favorite, get_currencies } from '../api-client';
import DataTable from '../components/DataTable';
import type { FavoritePair, CreateFavoritePair, Currency } from '../types';

function FavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoritePair[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CreateFavoritePair>({
    from_currency: '',
    to_currency: '',
    label: '',
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadFavorites();
    loadCurrencies();
  }, []);

  const loadFavorites = async () => {
    setLoading(true);
    try {
      const data = await get_favorites();
      setFavorites(data);
    } catch (error) {
      setToast((error as Error).message);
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
          to_currency: data.length > 1 ? data[1].code : data[0].code,
        }));
      }
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this favorite pair?')) return;
    
    setDeleting(id);
    try {
      await delete_favorite(id);
      setToast('Favorite removed successfully');
      loadFavorites();
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleCreate = async () => {
    if (!form.from_currency || !form.to_currency) {
      setToast('Please select both currencies');
      return;
    }
    
    if (form.from_currency === form.to_currency) {
      setToast('From and To currencies must be different');
      return;
    }

    setCreating(true);
    try {
      await create_favorite({
        ...form,
        label: form.label || `${form.from_currency} to ${form.to_currency}`,
      });
      setToast('Favorite added successfully');
      setShowModal(false);
      setForm({ from_currency: '', to_currency: '', label: '' });
      loadFavorites();
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const handleFavoriteClick = (favorite: FavoritePair) => {
    navigate(`/?from=${favorite.from_currency}&to=${favorite.to_currency}`);
  };

  const columns = [
    {
      key: 'from_currency' as keyof FavoritePair,
      header: 'From Currency',
      render: (value: string) => {
        const currency = currencies.find(c => c.code === value);
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1.2rem' }}>{currency?.flag_emoji}</span>
            <strong>{value}</strong>
            <span style={{ color: 'var(--text-secondary)' }}>
              {currency?.name}
            </span>
          </div>
        );
      },
    },
    {
      key: 'to_currency' as keyof FavoritePair,
      header: 'To Currency',
      render: (value: string) => {
        const currency = currencies.find(c => c.code === value);
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1.2rem' }}>{currency?.flag_emoji}</span>
            <strong>{value}</strong>
            <span style={{ color: 'var(--text-secondary)' }}>
              {currency?.name}
            </span>
          </div>
        );
      },
    },
    {
      key: 'label' as keyof FavoritePair,
      header: 'Label',
      render: (value: string | undefined) => value || '-',
    },
    {
      key: 'created_at' as keyof FavoritePair,
      header: 'Added',
      render: (value: string) => new Date(value).toLocaleDateString(),
    },
    {
      key: 'id' as keyof FavoritePair,
      header: 'Actions',
      render: (value: string, row: FavoritePair) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => handleFavoriteClick(row)}
            title="Use in converter"
          >
            🔄 Convert
          </button>
          <button
            className="btn btn-danger btn-sm btn-icon"
            onClick={() => handleDelete(value)}
            disabled={deleting === value}
            title="Remove favorite"
          >
            {deleting === value ? <span className="spinner"></span> : '🗑️'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">Favorite Currency Pairs</h1>
            <p className="page-subtitle">Quick access to your most used currency conversions</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setShowModal(true)}
          >
            ⭐ Add Favorite
          </button>
        </div>
      </div>

      <DataTable
        data={favorites}
        columns={columns}
        loading={loading}
        emptyMessage="No favorite pairs yet. Add your most used currency combinations for quick access."
      />

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Favorite Currency Pair</h2>
              <button
                onClick={() => setShowModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">From Currency *</label>
                <select
                  className="form-select"
                  value={form.from_currency}
                  onChange={(e) => setForm(prev => ({ ...prev, from_currency: e.target.value }))}
                >
                  <option value="">Select currency</option>
                  {currencies.map(currency => (
                    <option key={currency.code} value={currency.code}>
                      {currency.flag_emoji ? `${currency.flag_emoji} ` : ''}{currency.code} - {currency.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">To Currency *</label>
                <select
                  className="form-select"
                  value={form.to_currency}
                  onChange={(e) => setForm(prev => ({ ...prev, to_currency: e.target.value }))}
                >
                  <option value="">Select currency</option>
                  {currencies.map(currency => (
                    <option key={currency.code} value={currency.code}>
                      {currency.flag_emoji ? `${currency.flag_emoji} ` : ''}{currency.code} - {currency.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Label (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. USD to EUR for travel"
                  value={form.label}
                  onChange={(e) => setForm(prev => ({ ...prev, label: e.target.value }))}
                  maxLength={100}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowModal(false)}
                disabled={creating}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={creating || !form.from_currency || !form.to_currency}
              >
                {creating ? <span className="spinner"></span> : null}
                Add Favorite
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button 
            onClick={() => setToast(null)}
            style={{ background: 'none', border: 'none', color: 'white', marginLeft: '1rem', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

export default FavoritesPage;