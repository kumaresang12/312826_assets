import React, { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { Player, PlayerCreate, PlayerUpdate, PlayersListParams, PlayerStatus } from '../types';
import { PLAYER_STATUS_OPTIONS } from '../types';
import { get_players, create_player, update_player, delete_player } from '../api-client';

export default function PlayersPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [filters, setFilters] = useState<PlayersListParams>({});
  const [createForm, setCreateForm] = useState<PlayerCreate>({ username: '', email: '', status: 'active' });
  const [editForm, setEditForm] = useState<PlayerUpdate | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadPlayers = async (params: PlayersListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_players(params);
      setPlayers(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlayers(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const newPlayer = await create_player(createForm);
      setPlayers(prev => [...prev, newPlayer]);
      setShowCreateModal(false);
      setCreateForm({ username: '', email: '', status: 'active' });
      setToast('Player created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlayer || !editForm || submitting) return;
    setSubmitting(true);
    try {
      const updatedPlayer = await update_player(editingPlayer.id, editForm);
      setPlayers(prev => prev.map(p => p.id === editingPlayer.id ? updatedPlayer : p));
      setEditingPlayer(null);
      setEditForm(null);
      setToast('Player updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (player: Player) => {
    if (!window.confirm(`Delete player "${player.username}"?`)) return;
    try {
      await delete_player(player.id);
      setPlayers(prev => prev.filter(p => p.id !== player.id));
      setToast('Player deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (player: Player) => {
    setEditingPlayer(player);
    setEditForm({
      username: player.username,
      status: player.status,
      prestige_level: player.prestige_level
    });
  };

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}:${minutes.toString().padStart(2, '0')}:00`;
    return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`;
  };

  const columns: Column<Player>[] = [
    { key: 'username', header: 'Username' },
    { key: 'email', header: 'Email' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'prestige_level',
      header: 'Prestige',
      render: (value) => (
        <span className={`prestige-badge ${Number(value) === 20 ? 'prestige-max' : ''}`}>
          P{value}
        </span>
      )
    },
    {
      key: 'total_playtime',
      header: 'Playtime',
      render: (value) => <span className="duration">{formatDuration(Number(value))}</span>
    },
    { key: 'games_played', header: 'Games' },
    {
      key: 'highest_score',
      header: 'High Score',
      render: (value) => value ? Number(value).toLocaleString() : '-'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="card">
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}

      <div className="card-header">
        <h2 className="card-title">Players</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Player
        </button>
      </div>

      <div className="card-body">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="input"
              placeholder="Search players..."
              value={filters.search || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as PlayerStatus || undefined }))}
            >
              <option value="">All</option>
              {PLAYER_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Prestige Level</label>
            <input
              type="number"
              className="input"
              min="0"
              max="20"
              placeholder="Level"
              value={filters.prestige_level || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, prestige_level: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <button className="btn btn-secondary" onClick={() => loadPlayers(filters)}>
            🔄 Refresh
          </button>
        </div>

        {loading ? (
          <div className="loading">Loading players...</div>
        ) : error ? (
          <div className="error">Error: {error}</div>
        ) : (
          <DataTable data={players} columns={columns} emptyMessage="No players found" />
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Player</h3>
              <button onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Username *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.username}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, username: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={createForm.status || 'active'}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as PlayerStatus }))}
                  >
                    {PLAYER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingPlayer && editForm && (
        <div className="modal-overlay" onClick={() => setEditingPlayer(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Player</h3>
              <button onClick={() => setEditingPlayer(null)}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Username *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.username || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, username: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-input"
                    required
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as PlayerStatus }) : null)}
                  >
                    {PLAYER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Prestige Level</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    max="20"
                    value={editForm.prestige_level || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, prestige_level: e.target.value ? Number(e.target.value) : undefined }) : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingPlayer(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}