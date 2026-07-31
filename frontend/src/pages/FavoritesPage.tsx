import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_favorites, create_favorite, update_favorite, delete_favorite, list_timezones } from '../api-client';
import type { FavoriteResponse, TimezoneResponse, CreateFavoriteInput, UpdateFavoriteInput } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getSessionId(): string {
  return localStorage.getItem('tz_session_id') || '';
}
export default function FavoritesPage() {
  const navigate = useNavigate();
  const sessionId = getSessionId();
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFavorite, setEditingFavorite] = useState<FavoriteResponse | null>(null);
  const [tzSearch, setTzSearch] = useState('');
  const [timezones, setTimezones] = useState<TimezoneResponse[]>([]);
  const [tzLoading, setTzLoading] = useState(false);
  const [selectedTz, setSelectedTz] = useState<TimezoneResponse | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [customLabel, setCustomLabel] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!sessionId) {
      setLoading(false);
      return;
    }
    const load = async () => {
      setLoading(true);
      try {
        const data = await list_favorites(sessionId);
        setFavorites(data.items.sort((a, b) => a.display_order - b.display_order));
      } catch (e) {
        setToast((e as Error).message);
        setTimeout(() => setToast(null), 3000);
      }
      setLoading(false);
    };
    load();
  }, [sessionId]);
  useEffect(() => {
    if (!modalOpen || editingFavorite) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setTzLoading(true);
      try {
        const data = await list_timezones({ search: tzSearch, limit: 20 });
        setTimezones(data.items);
      } catch (e) { console.error(e); }
      setTzLoading(false);
    }, 150);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [tzSearch, modalOpen, editingFavorite]);
  const filteredFavorites = search
    ? favorites.filter(f =>
        f.city.toLowerCase().includes(search.toLowerCase()) ||
        f.timezone_id.toLowerCase().includes(search.toLowerCase()) ||
        (f.custom_label && f.custom_label.toLowerCase().includes(search.toLowerCase()))
      )
    : favorites;
  const openAddModal = () => {
    setEditingFavorite(null);
    setSelectedTz(null);
    setTzSearch('');
    setCustomLabel('');
    setDisplayOrder(favorites.length);
    setModalOpen(true);
  };
  const openEditModal = (fav: FavoriteResponse) => {
    setEditingFavorite(fav);
    setCustomLabel(fav.custom_label || '');
    setDisplayOrder(fav.display_order);
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingFavorite) {
        const data: UpdateFavoriteInput = { custom_label: customLabel || null, display_order: displayOrder };
        await update_favorite(editingFavorite.id, data);
        setFavorites(prev => prev.map(f => f.id === editingFavorite.id ? { ...f, ...data } : f).sort((a, b) => a.display_order - b.display_order));
        setToast('Favorite updated');
      } else if (selectedTz) {
        const data: CreateFavoriteInput = {
          timezone_id: selectedTz.timezone_id,
          session_id: sessionId,
          custom_label: customLabel || null,
          display_order: displayOrder,
        };
        const created = await create_favorite(data);
        setFavorites(prev => [...prev, created].sort((a, b) => a.display_order - b.display_order));
        setToast('Favorite added');
      }
      setTimeout(() => setToast(null), 2000);
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
    setSaving(false);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this timezone from favorites?')) return;
    setDeleting(id);
    try {
      await delete_favorite(id);
      setFavorites(prev => prev.filter(f => f.id !== id));
      setToast('Favorite removed');
      setTimeout(() => setToast(null), 2000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
    setDeleting(null);
  };
  const handleUseInConverter = (fav: FavoriteResponse) => {
    navigate(`/convert?source=${encodeURIComponent(fav.timezone_id)}`);
  };
  const columns: Column<FavoriteResponse>[] = [
    { key: 'custom_label', header: 'Label', render: (_, row) => (
      <span style={{ fontWeight: 500 }}>{row.custom_label || row.city}</span>
    )},
    { key: 'timezone_id', header: 'Timezone' },
    { key: 'abbreviation', header: 'Abbr' },
    { key: 'utc_offset', header: 'UTC Offset', render: (v) => {
      const offset = String(v);
      const cls = offset.startsWith('+') && offset !== '+00:00' ? 'offset-positive' : offset.startsWith('-') ? 'offset-negative' : 'offset-neutral';
      return <span className={cls}>{offset}</span>;
    }},
    { key: 'display_order', header: 'Order' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleUseInConverter(row)} title="Use in Converter">🔄</button>
        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button
          className="btn btn-ghost btn-sm btn-icon"
          onClick={() => handleDelete(row.id)}
          disabled={deleting === row.id}
          title="Delete"
        >
          {deleting === row.id ? '⏳' : '🗑️'}
        </button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Favorite Timezones</h1>
            <p className="page-subtitle">Manage your frequently used timezones</p>
          </div>
          <button className="btn btn-primary" onClick={openAddModal}>+ Add Favorite</button>
        </div>
      </div>
      <div className="card">
        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Search favorites..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <DataTable
          data={filteredFavorites}
          columns={columns}
          loading={loading}
          emptyMessage="No favorites saved. Add your frequently used timezones for quick access."
        />
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingFavorite ? 'Edit Favorite' : 'Add Favorite'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            {!editingFavorite && (
              <div className="form-group">
                <label className="form-label">Timezone *</label>
                <div className="dropdown-container">
                  <input
                    type="text"
                    className="dropdown-input"
                    value={tzSearch}
                    onChange={(e) => { setTzSearch(e.target.value); setSelectedTz(null); }}
                    onFocus={() => setDropdownOpen(true)}
                    onBlur={() => setTimeout(() => setDropdownOpen(false), 200)}
                    placeholder="Search timezone..."
                  />
                  {dropdownOpen && (
                    <div className="dropdown-list">
                      {tzLoading ? (
                        <div style={{ padding: '0.75rem', textAlign: 'center' }}>
                          <div className="loading-spinner" style={{ margin: '0 auto' }}></div>
                        </div>
                      ) : timezones.length === 0 ? (
                        <div style={{ padding: '0.75rem', color: 'var(--color-text-muted)' }}>No timezones found</div>
                      ) : (
                        timezones.map(tz => (
                          <div
                            key={tz.timezone_id}
                            className={`dropdown-item ${selectedTz?.timezone_id === tz.timezone_id ? 'dropdown-item-selected' : ''}`}
                            onClick={() => { setSelectedTz(tz); setTzSearch(tz.display_name); setDropdownOpen(false); }}
                          >
                            {tz.display_name}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Custom Label</label>
              <input
                type="text"
                className="form-input"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="e.g., Home, Office, Client"
                maxLength={50}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Display Order</label>
              <input
                type="number"
                className="form-input"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                min={0}
              />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={saving || (!editingFavorite && !selectedTz)}
              >
                {saving ? 'Saving...' : editingFavorite ? 'Update' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}