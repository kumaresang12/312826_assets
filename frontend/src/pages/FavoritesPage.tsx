import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import { get_favorites, create_favorite, update_favorite, delete_favorite, get_timezones } from '../api-client';
import type { 
  FavoriteResponse, 
  CreateFavoriteRequest,
  TimezoneResponse 
} from '../types';

function FavoritesPage() {
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [timezones, setTimezones] = useState<TimezoneResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CreateFavoriteRequest>({
    label: '',
    from_timezone: '',
    to_timezone: '',
    is_primary: false
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadFavorites = async () => {
    setLoading(true);
    try {
      const response = await get_favorites();
      setFavorites(response.favorites);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTimezones = async () => {
    try {
      const response = await get_timezones();
      setTimezones(response.timezones);
    } catch (err) {
      console.error('Failed to load timezones:', err);
    }
  };

  useEffect(() => {
    loadFavorites();
    loadTimezones();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        const updated = await update_favorite(editingId, form);
        setFavorites(prev => prev.map(f => f.id === editingId ? updated : f));
        setToast('Favorite updated successfully');
      } else {
        const newFavorite = await create_favorite(form);
        setFavorites(prev => [newFavorite, ...prev]);
        setToast('Favorite created successfully');
      }
      setShowModal(false);
      setEditingId(null);
      setForm({ label: '', from_timezone: '', to_timezone: '', is_primary: false });
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (favorite: FavoriteResponse) => {
    setEditingId(favorite.id);
    setForm({
      label: favorite.label,
      from_timezone: favorite.from_timezone,
      to_timezone: favorite.to_timezone,
      is_primary: favorite.is_primary
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this favorite?')) return;
    try {
      await delete_favorite(id);
      setFavorites(prev => prev.filter(f => f.id !== id));
      setToast('Favorite deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns = [
    {
      key: 'label' as keyof FavoriteResponse,
      header: 'Label'
    },
    {
      key: 'from_timezone' as keyof FavoriteResponse,
      header: 'From Timezone'
    },
    {
      key: 'to_timezone' as keyof FavoriteResponse,
      header: 'To Timezone'
    },
    {
      key: 'usage_count' as keyof FavoriteResponse,
      header: 'Usage Count'
    },
    {
      key: 'is_primary' as keyof FavoriteResponse,
      header: 'Primary',
      render: (value: FavoriteResponse[keyof FavoriteResponse], row: FavoriteResponse) => (
        <span className={`star-icon ${value ? '' : 'empty'}`}>
          ★
        </span>
      )
    },
    {
      key: 'last_used' as keyof FavoriteResponse,
      header: 'Last Used',
      render: (value: FavoriteResponse[keyof FavoriteResponse], row: FavoriteResponse) => value ? new Date(String(value)).toLocaleDateString() : 'Never'
    },
    {
      key: 'id' as keyof FavoriteResponse,
      header: 'Actions',
      render: (value: FavoriteResponse[keyof FavoriteResponse], row: FavoriteResponse) => (
        <div className="actions-cell">
          <button 
            className="icon-btn"
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="icon-btn"
            onClick={() => handleDelete(String(value))}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Favorite Timezone Pairs</h1>
        <p className="page-subtitle">Save frequently used timezone conversions</p>
      </div>

      <div className="filters">
        <button 
          className="btn btn-primary"
          onClick={() => {
            setEditingId(null);
            setForm({ label: '', from_timezone: '', to_timezone: '', is_primary: false });
            setShowModal(true);
          }}
        >
          + Add Favorite
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {loading && <div className="loading">Loading favorites...</div>}
      {!loading && <DataTable data={favorites} columns={columns} />}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingId ? 'Edit Favorite' : 'Add Favorite'}
              </h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Label <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="input"
                    value={form.label}
                    onChange={(e) => setForm(prev => ({ ...prev, label: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">From Timezone <span className="form-required">*</span></label>
                  <select
                    className="select"
                    value={form.from_timezone}
                    onChange={(e) => setForm(prev => ({ ...prev, from_timezone: e.target.value }))}
                    required
                  >
                    <option value="">Select timezone</option>
                    {timezones.map(tz => (
                      <option key={tz.id} value={tz.id}>{tz.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">To Timezone <span className="form-required">*</span></label>
                  <select
                    className="select"
                    value={form.to_timezone}
                    onChange={(e) => setForm(prev => ({ ...prev, to_timezone: e.target.value }))}
                    required
                  >
                    <option value="">Select timezone</option>
                    {timezones.map(tz => (
                      <option key={tz.id} value={tz.id}>{tz.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={form.is_primary}
                      onChange={(e) => setForm(prev => ({ ...prev, is_primary: e.target.checked }))}
                    />
                    Mark as primary
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default FavoritesPage;