import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_denials, update_denial, create_denial_appeal } from '../api-client';
import type { Denial, DenialUpdate, DenialListParams, DenialStatus, DenialReason, AppealCreate } from '../types';
import { DENIAL_STATUS_OPTIONS, DENIAL_REASON_OPTIONS } from '../types';

export default function DenialsPage() {
  const navigate = useNavigate();
  const [denials, setDenials] = useState<Denial[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DenialListParams>({ page: 1, page_size: 20 });
  const [sortBy, setSortBy] = useState<string>('denial_date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAppealModal, setShowAppealModal] = useState(false);
  const [selectedDenial, setSelectedDenial] = useState<Denial | null>(null);
  const [editForm, setEditForm] = useState<DenialUpdate>({});
  const [appealForm, setAppealForm] = useState<AppealCreate>({ appeal_notes: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: DenialListParams = filters) => {
    setLoading(true);
    try {
      const res = await list_denials({ ...params, sort_by: sortBy as DenialListParams['sort_by'], order: sortOrder });
      setDenials(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters, sortBy, sortOrder]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const openEditModal = (denial: Denial) => {
    setSelectedDenial(denial);
    setEditForm({
      status: denial.status,
      appeal_notes: denial.appeal_notes || '',
      resolution_date: denial.resolution_date || undefined,
      resolution_notes: denial.resolution_notes || '',
    });
    setShowEditModal(true);
  };

  const openAppealModal = (denial: Denial) => {
    setSelectedDenial(denial);
    setAppealForm({ appeal_notes: '' });
    setShowAppealModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDenial) return;
    setSaving(true);
    try {
      await update_denial(selectedDenial.id, editForm);
      showToast('Denial updated successfully', 'success');
      setShowEditModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAppealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDenial) return;
    setSaving(true);
    try {
      await create_denial_appeal(selectedDenial.id, appealForm);
      showToast('Appeal filed successfully', 'success');
      setShowAppealModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const getStatusPill = (status: DenialStatus) => {
    const colors: Record<DenialStatus, string> = {
      new: 'red',
      under_review: 'yellow',
      appealed: 'purple',
      resolved: 'green',
      written_off: 'gray',
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };

  const getReasonBadge = (reason: DenialReason) => {
    const colors: Record<DenialReason, string> = {
      missing_info: 'blue',
      not_covered: 'red',
      pre_auth_required: 'orange',
      duplicate: 'gray',
      timely_filing: 'yellow',
      coding_error: 'purple',
      other: 'gray',
    };
    return <span className={`pill ${colors[reason]}`}>{reason.replace(/_/g, ' ')}</span>;
  };

  const getDeadlinePill = (deadline: string | null) => {
    if (!deadline) return '—';
    const d = new Date(deadline);
    const now = new Date();
    const daysLeft = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) return <span className="pill red">Expired</span>;
    if (daysLeft <= 14) return <span className="pill yellow">{daysLeft} days left</span>;
    return formatDate(deadline);
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    return `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}/${d.getFullYear()}`;
  };

  const formatCurrency = (val: number) => {
    return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const columns: Column<Denial>[] = [
    { key: 'denial_date', header: 'Date', render: (v) => formatDate(v as string) },
    { key: 'claim_number', header: 'Claim #', render: (v, row) => <a style={{ color: 'var(--color-accent)', cursor: 'pointer' }} onClick={() => navigate(`/claims/${row.claim_id}`)}>{v}</a> },
    { key: 'patient_name', header: 'Patient' },
    { key: 'denial_code', header: 'Code' },
    { key: 'denial_reason', header: 'Reason', render: (v) => getReasonBadge(v as DenialReason) },
    { key: 'denied_amount', header: 'Amount', render: (v) => <span className="currency text-danger">{formatCurrency(v as number)}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as DenialStatus) },
    { key: 'appeal_deadline', header: 'Appeal Deadline', render: (v) => getDeadlinePill(v as string | null) },
    {
      key: 'id',
      header: 'Actions',
      sortable: false,
      render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          {(row.status === 'new' || row.status === 'under_review') && (
            <button className="action-btn" onClick={() => openAppealModal(row)} title="File Appeal" style={{ color: 'var(--color-purple)' }}>📝</button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Denials</h1>
          <p className="page-subtitle">Manage claim denials and appeals</p>
        </div>
      </div>

      <div className="filters-bar">
        <div className="search-input">
          <input
            type="text"
            placeholder="Search by claim # or denial code..."
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as DenialStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {DENIAL_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.denial_reason || ''}
          onChange={(e) => setFilters((f) => ({ ...f, denial_reason: e.target.value as DenialReason || undefined, page: 1 }))}
        >
          <option value="">All Reasons</option>
          {DENIAL_REASON_OPTIONS.map((r) => (
            <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={denials}
        columns={columns}
        keyField="id"
        loading={loading}
        emptyMessage="No denials found"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
      />

      <div className="pagination">
        <div className="pagination-info">
          Showing {denials.length} of {total} denials
        </div>
        <div className="pagination-controls">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>
            Previous
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const p = Math.max(1, page - 2) + i;
            if (p > totalPages) return null;
            return (
              <button
                key={p}
                className={`pagination-btn ${p === page ? 'active' : ''}`}
                onClick={() => setFilters((f) => ({ ...f, page: p }))}
              >
                {p}
              </button>
            );
          })}
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>
            Next
          </button>
        </div>
      </div>

      {showEditModal && selectedDenial && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Denial</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid single">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-input"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as DenialStatus }))}
                    >
                      {DENIAL_STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Appeal Notes</label>
                    <textarea
                      className="form-input"
                      value={editForm.appeal_notes || ''}
                      onChange={(e) => setEditForm((f) => ({ ...f, appeal_notes: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Resolution Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.resolution_date || ''}
                      onChange={(e) => setEditForm((f) => ({ ...f, resolution_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Resolution Notes</label>
                    <textarea
                      className="form-input"
                      value={editForm.resolution_notes || ''}
                      onChange={(e) => setEditForm((f) => ({ ...f, resolution_notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAppealModal && selectedDenial && (
        <div className="modal-overlay" onClick={() => setShowAppealModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">File Appeal</h2>
              <button className="modal-close" onClick={() => setShowAppealModal(false)}>×</button>
            </div>
            <form onSubmit={handleAppealSubmit}>
              <div className="modal-body">
                <div className="detail-section" style={{ marginBottom: 20, padding: 16 }}>
                  <div className="detail-row">
                    <span className="detail-label">Claim</span>
                    <span className="detail-value">#{selectedDenial.claim_number}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Denial Code</span>
                    <span className="detail-value">{selectedDenial.denial_code}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Denial Reason</span>
                    <span className="detail-value">{getReasonBadge(selectedDenial.denial_reason)}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Amount</span>
                    <span className="detail-value text-danger">{formatCurrency(selectedDenial.denied_amount)}</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Appeal Notes <span className="required">*</span></label>
                  <textarea
                    className="form-input"
                    rows={5}
                    value={appealForm.appeal_notes}
                    onChange={(e) => setAppealForm({ appeal_notes: e.target.value })}
                    placeholder="Provide detailed justification for the appeal..."
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAppealModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Filing...' : 'File Appeal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span className="toast-message">{toast.message}</span>
          <button className="toast-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}