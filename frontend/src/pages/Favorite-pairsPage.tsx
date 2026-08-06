import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_favorite_pairs, create_favorite_pair, update_favorite_pair, delete_favorite_pair, get_currencies } from '../api-client';
import type { FavoritePairResponse, FavoritePairCreate, FavoritePairUpdate, CurrencyResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function FavoritePairsPage() {
  const navigate = useNavigate();
  const [pairs, setPairs] = useState<FavoritePairResponse[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPair, setEditingPair] = useState<FavoritePairResponse | null>(null);
  const [createForm, setCreateForm] = useState<FavoritePairCreate>({ source_currency: 'USD', target_currency: 'EUR', label: '' });
  const [editForm, setEditForm] = useState<FavoritePairUpdate>({ label: '', display_order: 0 });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [pairsData, currData] = await Promise.all([get_favorite_pairs(), get_currencies()]);
        setPairs(pairsData.sort((a, b) => (a.display_order || 0) - (b.display_order || 0)));
        setCurrencies(currData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const newPair = await create_favorite_pair(createForm);
      setPairs([...pairs, newPair]);
      setShowCreateModal(false);
      setCreateForm({ source_currency: 'USD', target_currency: 'EUR', label: '' });
      setToast('Favorite pair added!');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (pair: FavoritePairResponse) => {
    setEditingPair(pair);
    setEditForm({ label: pair.label || '', display_order: pair.display_order || 0 });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editingPair) return;
    setSubmitting(true);
    try {
      const updated = await update_favorite_pair(editingPair.id, editForm);
      setPairs(pairs.map(p => p.id === updated.id ? updated : p));
      setShowEditModal(false);
      setEditingPair(null);
      setToast('Favorite pair updated!');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this favorite pair?')) return;
    try {
      await delete_favorite_pair(id);
      setPairs(pairs.filter(p => p.id !== id));
      setToast('Favorite pair removed');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleUsePair = (pair: FavoritePairResponse) => {
    navigate(`/?source=${pair.source_currency}&target=${pair.target_currency}`);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const columns: Column<FavoritePairResponse>[] = [
    { key: 'label', header: 'Label', render: (v, row) => v || `${row.source_currency} → ${row.target_currency}` },
    { key: 'source_currency', header: 'From' },
    { key: 'target_currency', header: 'To' },
    { key: 'display_order', header: 'Order', render: v => String(v ?? 0) },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    {
      key: 'actions', header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleUsePair(row)} title="Use this pair">💱</button>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="page-title">Favorite Pairs</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Favorite</button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : error ? (
          <div className="error-text">{error}</div>
        ) : pairs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">⭐</div>
            <div className="empty-text">No favorite pairs</div>
            <div className="empty-hint">Add your frequently used currency pairs for quick access!</div>
          </div>
        ) : (
          <DataTable data={pairs} columns={columns} keyField="id" />
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Favorite Pair</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label">From Currency *</label>
              <select
                className="form-select"
                value={createForm.source_currency}
                onChange={e => setCreateForm({ ...createForm, source_currency: e.target.value })}
              >
                {currencies.map(c => (
                  <option key={c.code} value={c.code}>{c.flag_emoji} {c.code} - {c.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">To Currency *</label>
              <select
                className="form-select"
                value={createForm.target_currency}
                onChange={e => setCreateForm({ ...createForm, target_currency: e.target.value })}
              >
                {currencies.map(c => (
                  <option key={c.code} value={c.code}>{c.flag_emoji} {c.code} - {c.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Label (optional)</label>
              <input
                type="text"
                className="form-input"
                value={createForm.label || ''}
                onChange={e => setCreateForm({ ...createForm, label: e.target.value })}
                maxLength={50}
                placeholder="e.g., US to Europe"
              />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Adding...' : 'Add Pair'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingPair && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Favorite Pair</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label">Pair</label>
              <input
                type="text"
                className="form-input"
                value={`${editingPair.source_currency} → ${editingPair.target_currency}`}
                disabled
              />
            </div>
            <div className="form-group">
              <label className="form-label">Label</label>
              <input
                type="text"
                className="form-input"
                value={editForm.label || ''}
                onChange={e => setEditForm({ ...editForm, label: e.target.value })}
                maxLength={50}
                placeholder="e.g., US to Europe"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Display Order</label>
              <input
                type="number"
                className="form-input"
                value={editForm.display_order || 0}
                onChange={e => setEditForm({ ...editForm, display_order: parseInt(e.target.value, 10) || 0 })}
                min={0}
              />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}