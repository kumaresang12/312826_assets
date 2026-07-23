import React, { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { GameSession, GameSessionCreate, GameSessionUpdate, SessionsListParams, SessionStatus, Biome, Player } from '../types';
import { SESSION_STATUS_OPTIONS, BIOME_OPTIONS } from '../types';
import { get_sessions, create_session, update_session, delete_session, get_players } from '../api-client';

export default function SessionsPage() {
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingSession, setEditingSession] = useState<GameSession | null>(null);
  const [filters, setFilters] = useState<SessionsListParams>({});
  const [createForm, setCreateForm] = useState<GameSessionCreate>({ player_id: '', biome: 'forest', level_seed: '' });
  const [editForm, setEditForm] = useState<GameSessionUpdate | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadSessions = async (params: SessionsListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_sessions(params);
      setSessions(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPlayers = async () => {
    try {
      const response = await get_players({ page_size: 100 });
      setPlayers(response.items);
    } catch (err) {
      console.error('Failed to load players:', err);
    }
  };

  useEffect(() => {
    loadSessions(filters);
  }, [filters]);

  useEffect(() => {
    loadPlayers();
  }, []);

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
      const newSession = await create_session(createForm);
      setSessions(prev => [...prev, newSession]);
      setShowCreateModal(false);
      setCreateForm({ player_id: '', biome: 'forest', level_seed: '' });
      setToast('Session created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSession || !editForm || submitting) return;
    setSubmitting(true);
    try {
      const updatedSession = await update_session(editingSession.id, editForm);
      setSessions(prev => prev.map(s => s.id === editingSession.id ? updatedSession : s));
      setEditingSession(null);
      setEditForm(null);
      setToast('Session updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (session: GameSession) => {
    if (!window.confirm(`Delete session "${session.session_id}"?`)) return;
    try {
      await delete_session(session.id);
      setSessions(prev => prev.filter(s => s.id !== session.id));
      setToast('Session deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (session: GameSession) => {
    setEditingSession(session);
    setEditForm({
      status: session.status,
      score: session.score,
      duration: session.duration,
      deaths: session.deaths,
      abilities_used: session.abilities_used,
      ended_at: session.ended_at
    });
  };

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const getPlayerName = (playerId: string): string => {
    const player = players.find(p => p.id === playerId);
    return player?.username || 'Unknown';
  };

  const columns: Column<GameSession>[] = [
    { key: 'session_id', header: 'Session ID' },
    {
      key: 'player_id',
      header: 'Player',
      render: (value) => getPlayerName(String(value))
    },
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
      key: 'biome',
      header: 'Biome',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    {
      key: 'score',
      header: 'Score',
      render: (value) => Number(value).toLocaleString()
    },
    {
      key: 'duration',
      header: 'Duration',
      render: (value) => <span className="duration">{formatDuration(Number(value))}</span>
    },
    { key: 'deaths', header: 'Deaths' },
    {
      key: 'started_at',
      header: 'Started',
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
        <h2 className="card-title">Game Sessions</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Session
        </button>
      </div>

      <div className="card-body">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Player</label>
            <select
              className="select"
              value={filters.player_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, player_id: e.target.value || undefined }))}
            >
              <option value="">All Players</option>
              {players.map(player => (
                <option key={player.id} value={player.id}>{player.username}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: (e.target.value as SessionStatus) || undefined }))}
            >
              <option value="">All</option>
              {SESSION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Biome</label>
            <select
              className="select"
              value={filters.biome || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, biome: (e.target.value as Biome) || undefined }))}
            >
              <option value="">All</option>
              {BIOME_OPTIONS.map(biome => (
                <option key={biome} value={biome}>{biome}</option>
              ))}
            </select>
          </div>
          <button className="btn btn-secondary" onClick={() => loadSessions(filters)}>
            🔄 Refresh
          </button>
        </div>

        {loading ? (
          <div className="loading">Loading sessions...</div>
        ) : error ? (
          <div className="error">Error: {error}</div>
        ) : (
          <DataTable data={sessions} columns={columns} emptyMessage="No sessions found" />
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Session</h3>
              <button onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Player *</label>
                  <select
                    className="form-input"
                    required
                    value={createForm.player_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, player_id: e.target.value }))}
                  >
                    <option value="">Select Player</option>
                    {players.map(player => (
                      <option key={player.id} value={player.id}>{player.username}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Biome *</label>
                  <select
                    className="form-input"
                    required
                    value={createForm.biome}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, biome: e.target.value as Biome }))}
                  >
                    {BIOME_OPTIONS.map(biome => (
                      <option key={biome} value={biome}>{biome}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Level Seed *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.level_seed}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, level_seed: e.target.value }))}
                  />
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

      {editingSession && editForm && (
        <div className="modal-overlay" onClick={() => setEditingSession(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Session</h3>
              <button onClick={() => setEditingSession(null)}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-input"
                    required
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as SessionStatus }) : null)}
                  >
                    {SESSION_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Score</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={editForm.score || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, score: e.target.value ? Number(e.target.value) : undefined }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (seconds)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={editForm.duration || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, duration: e.target.value ? Number(e.target.value) : undefined }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Deaths</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={editForm.deaths || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, deaths: e.target.value ? Number(e.target.value) : undefined }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Abilities Used (JSON)</label>
                  <textarea
                    className="form-textarea"
                    value={JSON.stringify(editForm.abilities_used || {}, null, 2)}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        setEditForm(prev => prev ? ({ ...prev, abilities_used: parsed }) : null);
                      } catch {
                        // Invalid JSON, ignore
                      }
                    }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Ended At</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.ended_at ? new Date(editForm.ended_at).toISOString().slice(0, 16) : ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, ended_at: e.target.value || null }) : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingSession(null)}>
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