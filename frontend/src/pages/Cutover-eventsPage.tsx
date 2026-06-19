import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import {
  list_cutover_events,
  create_cutover_event,
  update_cutover_event,
  delete_cutover_event,
  start_cutover_event,
  rollback_cutover_event
} from '../api-client';
import type {
  CutoverEventResponse,
  CutoverEventCreate,
  CutoverEventUpdate,
  CutoverEventListParams
} from '../types';
import { CUTOVER_EVENT_STATUS_OPTIONS } from '../types';

export default function CutoverEventsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<CutoverEventResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<CutoverEventListParams>({});
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [editItem, setEditItem] = useState<CutoverEventResponse | null>(null);
  const [rollbackItem, setRollbackItem] = useState<CutoverEventResponse | null>(null);
  const [rollbackReason, setRollbackReason] = useState('');
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<CutoverEventCreate>({
    name: '',
    description: '',
    scheduled_at: '',
    downtime_window_minutes: 60,
    rollback_deadline_minutes: 30
  });
  const [editForm, setEditForm] = useState<CutoverEventUpdate>({});

  const loadData = async (params: CutoverEventListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_cutover_events(params);
      setItems(data.items);
      setTotalPages(data.total_pages);
      setCurrentPage(data.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleCreate = async () => {
    setPendingAction('create');
    try {
      await create_cutover_event(createForm);
      setToast({ message: 'Cutover event created', type: 'success' });
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', scheduled_at: '', downtime_window_minutes: 60, rollback_deadline_minutes: 30 });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    setPendingAction('edit');
    try {
      await update_cutover_event(editItem.id, editForm);
      setToast({ message: 'Cutover event updated', type: 'success' });
      setShowEditModal(false);
      setEditItem(null);
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this cutover event?')) return;
    setPendingAction(id);
    try {
      await delete_cutover_event(id);
      setToast({ message: 'Cutover event deleted', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleStart = async (id: string) => {
    if (!window.confirm('Start this cutover event?')) return;
    setPendingAction(id);
    try {
      await start_cutover_event(id);
      setToast({ message: 'Cutover started', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleRollback = async () => {
    if (!rollbackItem || !rollbackReason) return;
    setPendingAction('rollback');
    try {
      await rollback_cutover_event(rollbackItem.id, { reason: rollbackReason });
      setToast({ message: 'Rollback initiated', type: 'success' });
      setShowRollbackModal(false);
      setRollbackItem(null);
      setRollbackReason('');
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const openEditModal = (item: CutoverEventResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      scheduled_at: item.scheduled_at,
      downtime_window_minutes: item.downtime_window_minutes,
      rollback_deadline_minutes: item.rollback_deadline_minutes
    });
    setShowEditModal(true);
  };

  const openRollbackModal = (item: CutoverEventResponse) => {
    setRollbackItem(item);
    setRollbackReason('');
    setShowRollbackModal(true);
  };

  const columns: Column<CutoverEventResponse>[] = [
    { key: 'event_number', header: 'Event #' },
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill status-${v}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'scheduled_at', header: 'Scheduled', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'downtime_window_minutes', header: 'Window (min)' },
    { key: 'actual_downtime_minutes', header: 'Actual (min)', render: (v) => v ?? '-' },
    { key: 'data_reconciliation_status', header: 'Reconciliation', render: (v) => v ? <span className={`status-pill status-${v}`}>{String(v)}</span> : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => navigate(`/cutover-events/${row.id}`)} title="View">👁</button>
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          {row.status === 'scheduled' && (
            <button className="btn btn-icon" onClick={() => handleStart(row.id)} disabled={pendingAction === row.id} title="Start">▶️</button>
          )}
          {row.status === 'in_progress' && (
            <button className="btn btn-icon" onClick={() => openRollbackModal(row)} disabled={pendingAction === row.id} title="Rollback">⏪</button>
          )}
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} disabled={pendingAction === row.id} title="Delete">🗑</button>
        </div>
      )
    }
  ];

  const formatDateTimeLocal = (isoStr: string) => {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Cutover Events</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Cutover Event</button>
      </div>

      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as CutoverEventListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {CUTOVER_EVENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state">Error: {error}</div>
        ) : (
          <>
            <DataTable data={items} columns={columns} keyField="id" />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={currentPage === 1} onClick={() => setFilters(prev => ({ ...prev, page: currentPage - 1 }))}>Previous</button>
                <span className="page-info">Page {currentPage} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={currentPage === totalPages} onClick={() => setFilters(prev => ({ ...prev, page: currentPage + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Cutover Event</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={createForm.name} onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Scheduled At</label>
                <input type="datetime-local" className="form-input" value={createForm.scheduled_at ? formatDateTimeLocal(createForm.scheduled_at) : ''} onChange={(e) => setCreateForm(prev => ({ ...prev, scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : '' }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Downtime Window (minutes)</label>
                <input type="number" className="form-input" value={createForm.downtime_window_minutes} onChange={(e) => setCreateForm(prev => ({ ...prev, downtime_window_minutes: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Rollback Deadline (minutes)</label>
                <input type="number" className="form-input" value={createForm.rollback_deadline_minutes ?? ''} onChange={(e) => setCreateForm(prev => ({ ...prev, rollback_deadline_minutes: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name || !createForm.scheduled_at || pendingAction === 'create'}>{pendingAction === 'create' ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Cutover Event</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled At</label>
                <input type="datetime-local" className="form-input" value={editForm.scheduled_at ? formatDateTimeLocal(editForm.scheduled_at) : ''} onChange={(e) => setEditForm(prev => ({ ...prev, scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Downtime Window (minutes)</label>
                <input type="number" className="form-input" value={editForm.downtime_window_minutes ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, downtime_window_minutes: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Rollback Deadline (minutes)</label>
                <input type="number" className="form-input" value={editForm.rollback_deadline_minutes ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, rollback_deadline_minutes: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={pendingAction === 'edit'}>{pendingAction === 'edit' ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {showRollbackModal && rollbackItem && (
        <div className="modal-overlay" onClick={() => setShowRollbackModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Rollback Cutover</h2>
              <button className="modal-close" onClick={() => setShowRollbackModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Rolling back: <strong>{rollbackItem.name}</strong></p>
              <div className="form-group">
                <label className="form-label required">Reason for Rollback</label>
                <textarea className="form-textarea" value={rollbackReason} onChange={(e) => setRollbackReason(e.target.value)} placeholder="Enter reason for rollback..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRollbackModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleRollback} disabled={!rollbackReason || pendingAction === 'rollback'}>{pendingAction === 'rollback' ? 'Rolling back...' : 'Confirm Rollback'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}