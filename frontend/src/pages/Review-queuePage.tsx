import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_review_queue, update_review_item, resolve_review_item } from '../api-client';
import type { ReviewItemResponse, ReviewListParams, ReviewItemUpdate, ReviewResolution, HoldReason, Priority, ResolutionDecision } from '../types';
import { HOLD_REASON_OPTIONS, PRIORITY_OPTIONS, RESOLUTION_DECISION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const holdReasonPillClass: Record<HoldReason, string> = {
  duplicate_detected: 'pill-purple',
  eligibility_conflict: 'pill-red',
  credit_dispute: 'pill-orange',
  missing_information: 'pill-yellow'
};
const priorityPillClass: Record<Priority, string> = {
  low: 'pill-gray',
  medium: 'pill-blue',
  high: 'pill-orange',
  urgent: 'pill-red'
};
const statusPillClass: Record<string, string> = {
  pending: 'pill-yellow',
  in_progress: 'pill-blue',
  resolved: 'pill-green'
};
export default function ReviewQueuePage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ReviewItemResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ReviewListParams>({ page: 1, page_size: 20 });
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ReviewItemResponse | null>(null);
  const [assignForm, setAssignForm] = useState<ReviewItemUpdate>({});
  const [resolveForm, setResolveForm] = useState<ReviewResolution>({ decision: 'approved', resolution_notes: '' });
  const [saving, setSaving] = useState(false);
  const [updatingPriority, setUpdatingPriority] = useState<string | null>(null);
  const loadData = async (params: ReviewListParams) => {
    setLoading(true);
    try {
      const res = await list_review_queue(params);
      setItems(res.items);
      setTotal(res.total);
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
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openAssign = (item: ReviewItemResponse) => {
    setSelectedItem(item);
    setAssignForm({ assigned_to: item.assigned_to, priority: item.priority, details: item.details });
    setShowAssignModal(true);
  };
  const openResolve = (item: ReviewItemResponse) => {
    setSelectedItem(item);
    setResolveForm({ decision: 'approved', resolution_notes: '' });
    setShowResolveModal(true);
  };
  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setSaving(true);
    try {
      const updated = await update_review_item(selectedItem.id, assignForm);
      setItems(items.map(i => i.id === updated.id ? updated : i));
      setShowAssignModal(false);
      setToast('Review item updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setSaving(true);
    try {
      const updated = await resolve_review_item(selectedItem.id, resolveForm);
      setItems(items.map(i => i.id === updated.id ? updated : i));
      setShowResolveModal(false);
      setToast('Review resolved successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handlePriorityChange = async (item: ReviewItemResponse, newPriority: Priority) => {
    setUpdatingPriority(item.id);
    try {
      const updated = await update_review_item(item.id, { priority: newPriority });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      setToast('Priority updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingPriority(null);
    }
  };
  const columns: Column<ReviewItemResponse>[] = [
    {
      key: 'application_number',
      header: 'App #',
      render: (_, row) => (
        <span className="link" onClick={() => navigate(`/applications/${row.application_id}`)}>
          {row.application_number}
        </span>
      )
    },
    { key: 'applicant_name', header: 'Applicant' },
    {
      key: 'hold_reason',
      header: 'Hold Reason',
      render: v => <span className={`pill ${holdReasonPillClass[v as HoldReason]}`}>{String(v).replace(/_/g, ' ')}</span>
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (v, row) => (
        <select
          className="filter-select"
          style={{ padding: '4px 8px', minWidth: 'auto' }}
          value={String(v)}
          disabled={updatingPriority === row.id}
          onChange={e => handlePriorityChange(row, e.target.value as Priority)}
        >
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: v => <span className={`pill ${statusPillClass[String(v)]}`}>{String(v).replace(/_/g, ' ')}</span>
    },
    {
      key: 'assigned_to_name',
      header: 'Assigned To',
      render: v => String(v ?? 'Unassigned')
    },
    {
      key: 'sla_due_date',
      header: 'SLA Due',
      render: v => new Date(String(v)).toLocaleDateString()
    },
    {
      key: 'is_overdue',
      header: 'Overdue',
      render: v => v ? <span className="overdue-badge">OVERDUE</span> : '—'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openAssign(row)}>Assign</button>
          {row.status !== 'resolved' && (
            <button className="btn btn-sm btn-primary" onClick={() => openResolve(row)}>Resolve</button>
          )}
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Review Queue</h1>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.hold_reason || ''}
          onChange={e => setFilters(f => ({ ...f, hold_reason: e.target.value as HoldReason || undefined, page: 1 }))}
        >
          <option value="">All Hold Reasons</option>
          {HOLD_REASON_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={e => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined, page: 1 }))}
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <input
          type="text"
          className="filter-input"
          placeholder="Assigned to (UUID)"
          value={filters.assigned_to || ''}
          onChange={e => setFilters(f => ({ ...f, assigned_to: e.target.value || undefined, page: 1 }))}
        />
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading review queue...</div>
        ) : (
          <>
            <DataTable data={items} columns={columns} keyField="id" />
            <div className="pagination">
              <div className="pagination-info">Showing {items.length} of {total} items</div>
              <div className="pagination-buttons">
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={filters.page === 1}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={items.length < (filters.page_size || 20)}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {showAssignModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Review Item</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleAssign}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Assign To (UUID)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={assignForm.assigned_to || ''}
                    onChange={e => setAssignForm({ ...assignForm, assigned_to: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={assignForm.priority || ''}
                    onChange={e => setAssignForm({ ...assignForm, priority: e.target.value as Priority || undefined })}
                  >
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Details</label>
                  <textarea
                    className="form-textarea"
                    value={assignForm.details || ''}
                    onChange={e => setAssignForm({ ...assignForm, details: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showResolveModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowResolveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Resolve Review</h2>
              <button className="modal-close" onClick={() => setShowResolveModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleResolve}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Decision</label>
                  <select
                    className="form-select"
                    required
                    value={resolveForm.decision}
                    onChange={e => setResolveForm({ ...resolveForm, decision: e.target.value as ResolutionDecision })}
                  >
                    {RESOLUTION_DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Resolution Notes</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={resolveForm.resolution_notes}
                    onChange={e => setResolveForm({ ...resolveForm, resolution_notes: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowResolveModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Resolving...' : 'Resolve'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('successfully') || toast.includes('updated') ? 'success' : 'error'}`}>{toast}</div>}
    </div>
  );
}