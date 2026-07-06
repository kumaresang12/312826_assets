import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_class_sessions, create_session, update_session, generate_qr_code, get_classes } from '../api-client';
import type { SessionResponse, CreateSessionRequest, UpdateSessionRequest, SessionListParams, ClassResponse, QRCodeResponse } from '../types';
import { SESSION_STATUS_OPTIONS } from '../types';

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SessionListParams>({});
  const [selectedClassId, setSelectedClassId] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [editingSession, setEditingSession] = useState<SessionResponse | null>(null);
  const [qrData, setQrData] = useState<QRCodeResponse | null>(null);
  const [qrCountdown, setQrCountdown] = useState(0);
  const [createForm, setCreateForm] = useState<CreateSessionRequest>({
    class_id: '',
    title: '',
    scheduled_date: '',
    start_time: '',
    end_time: ''
  });
  const [editForm, setEditForm] = useState<UpdateSessionRequest>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadSessions = async () => {
    if (!selectedClassId) {
      setSessions([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await get_class_sessions(selectedClassId, filters);
      setSessions(response.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.items);
    } catch (err) {
      console.error('Failed to load classes:', err);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    loadSessions();
  }, [selectedClassId, filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    if (qrCountdown > 0) {
      const timer = setTimeout(() => setQrCountdown(qrCountdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (qrCountdown === 0 && showQRModal) {
      setShowQRModal(false);
      setQrData(null);
    }
  }, [qrCountdown, showQRModal]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newSession = await create_session(createForm);
      setSessions(prev => [...prev, newSession]);
      setShowCreateModal(false);
      setCreateForm({
        class_id: '',
        title: '',
        scheduled_date: '',
        start_time: '',
        end_time: ''
      });
      setToast('Session created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSession) return;
    
    try {
      const updated = await update_session(editingSession.id, editForm);
      setSessions(prev => prev.map(s => s.id === updated.id ? updated : s));
      setShowEditModal(false);
      setEditingSession(null);
      setEditForm({});
      setToast('Session updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleGenerateQR = async (session: SessionResponse) => {
    try {
      const qr = await generate_qr_code(session.id);
      setQrData(qr);
      setQrCountdown(900); // 15 minutes
      setShowQRModal(true);
      setToast('QR code generated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (session: SessionResponse) => {
    setEditingSession(session);
    setEditForm({
      title: session.title,
      description: session.description,
      scheduled_date: session.scheduled_date,
      start_time: session.start_time,
      end_time: session.end_time,
      status: session.status
    });
    setShowEditModal(true);
  };

  const getStatusBadge = (status: string) => (
    <span className={`status-badge status-${status}`}>
      {status}
    </span>
  );

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const columns: Column<SessionResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'class_name', header: 'Class' },
    { key: 'scheduled_date', header: 'Date' },
    { key: 'start_time', header: 'Start Time' },
    { key: 'end_time', header: 'End Time' },
    { 
      key: 'attendance_count', 
      header: 'Attendance',
      render: (value, row) => `${value || 0}/${row.total_students || 0}`
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button 
            className="action-btn edit" 
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="action-btn" 
            onClick={() => handleGenerateQR(row)}
            title="Generate QR"
          >
            📱
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1>Sessions</h1>
        <div className="page-actions">
          <button 
            className="btn btn-primary" 
            onClick={() => setShowCreateModal(true)}
            disabled={!selectedClassId}
          >
            + Add Session
          </button>
        </div>
      </div>

      <div className="card filters-card">
        <div className="card-content">
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Class *</label>
              <select 
                className="form-select"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                <option value="">Select Class</option>
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select 
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
              >
                <option value="">All Statuses</option>
                {SESSION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">From Date</label>
              <input 
                type="date"
                className="form-input"
                value={filters.date_from || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">To Date</label>
              <input 
                type="date"
                className="form-input"
                value={filters.date_to || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined }))}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={sessions}
          columns={columns}
          loading={loading}
          emptyMessage={selectedClassId ? "No sessions found" : "Please select a class to view sessions"}
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Session</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Class *</label>
                    <select
                      className="form-select"
                      value={createForm.class_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, class_id: e.target.value }))}
                      required
                    >
                      <option value="">Select Class</option>
                      {classes.map(cls => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} ({cls.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Title *</label>
                    <input
                      className="form-input"
                      value={createForm.title}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group form-grid-full">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      value={createForm.scheduled_date}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, scheduled_date: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Start Time *</label>
                    <input
                      type="time"
                      className="form-input"
                      value={createForm.start_time}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, start_time: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">End Time *</label>
                    <input
                      type="time"
                      className="form-input"
                      value={createForm.end_time}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, end_time: e.target.value }))}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingSession && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Session</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input
                      className="form-input"
                      value={editForm.title || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {SESSION_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group form-grid-full">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.scheduled_date || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, scheduled_date: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Start Time</label>
                    <input
                      type="time"
                      className="form-input"
                      value={editForm.start_time || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, start_time: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">End Time</label>
                    <input
                      type="time"
                      className="form-input"
                      value={editForm.end_time || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, end_time: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showQRModal && qrData && (
        <div className="modal-overlay" onClick={() => setShowQRModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">QR Code for Attendance</h2>
              <button className="modal-close" onClick={() => setShowQRModal(false)}>×</button>
            </div>
            <div className="modal-content" style={{ textAlign: 'center' }}>
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ 
                  width: '200px', 
                  height: '200px', 
                  border: '1px solid var(--gray-300)', 
                  margin: '0 auto',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'var(--gray-50)'
                }}>
                  QR Code: {qrData.token.slice(0, 8)}...
                </div>
              </div>
              <p>Time remaining: <strong>{formatCountdown(qrCountdown)}</strong></p>
              <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem' }}>
                Students can scan this QR code to mark their attendance
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}