import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { Session, CreateSessionRequest, UpdateSessionRequest } from '../types';
import { create_session, get_session, update_session, delete_session } from '../api-client';

export default function SessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [createForm, setCreateForm] = useState<CreateSessionRequest>({ name: '', description: null });
  const [editForm, setEditForm] = useState<UpdateSessionRequest | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadSessions = async () => {
    try {
      setLoading(true);
      // Since there's no list sessions endpoint, we'll use a mock array
      // In a real implementation, you would fetch from an endpoint
      setSessions([]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const session = await create_session(createForm);
      setSessions([...sessions, session]);
      setCreateForm({ name: '', description: null });
      setShowCreateModal(false);
      setToast('Session created successfully');
      
      // Set as current session
      localStorage.setItem('currentSessionId', session.id);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editForm) return;

    try {
      const updatedSession = await update_session(editingId, editForm);
      setSessions(sessions.map(s => s.id === editingId ? updatedSession : s));
      setEditForm(null);
      setEditingId(null);
      setShowEditModal(false);
      setToast('Session updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDeleteSession = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this session? All calculations will be deleted.')) return;
    
    try {
      await delete_session(id);
      setSessions(sessions.filter(s => s.id !== id));
      setToast('Session deleted successfully');
      
      // Clear current session if it was deleted
      if (localStorage.getItem('currentSessionId') === id) {
        localStorage.removeItem('currentSessionId');
      }
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (session: Session) => {
    setEditForm({ 
      name: session.name, 
      description: session.description 
    });
    setEditingId(session.id);
    setShowEditModal(true);
  };

  const setCurrentSession = (sessionId: string) => {
    localStorage.setItem('currentSessionId', sessionId);
    setToast('Session set as current');
  };

  const columns: Column<Session>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'calculation_count', 
      header: 'Calculations',
      render: (value) => value || 0
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn"
            onClick={() => setCurrentSession(row.id)}
            title="Set as current session"
          >
            Use
          </button>
          <button
            className="icon-btn"
            onClick={() => openEditModal(row)}
            title="Edit session"
          >
            ✏️
          </button>
          <button
            className="icon-btn danger"
            onClick={() => handleDeleteSession(row.id)}
            title="Delete session"
          >
            ✕
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculator Sessions</h1>
        <p className="page-description">Manage your calculator sessions</p>
      </div>

      <div className="page-actions">
        <button className="btn primary" onClick={() => setShowCreateModal(true)}>
          New Session
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading sessions...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : (
          <DataTable
            data={sessions}
            columns={columns}
            emptyMessage="No sessions found. Create your first session to get started."
          />
        )}
      </div>

      {showCreateModal && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create New Session</h2>
            </div>
            
            <form onSubmit={handleCreateSession}>
              <div className="form-group">
                <label>Name *</label>
                <input
                  type="text"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  placeholder="Enter session name"
                />
              </div>
              
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={createForm.description || ''}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value || null })}
                  placeholder="Optional description"
                />
              </div>
              
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn primary">
                  Create Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Session</h2>
            </div>
            
            <form onSubmit={handleEditSession}>
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  placeholder="Enter session name"
                />
              </div>
              
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value || null })}
                  placeholder="Optional description"
                />
              </div>
              
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn primary">
                  Update Session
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