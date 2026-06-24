import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_cutovers, create_cutover, update_cutover, delete_cutover, list_services } from '../api-client';
import type { CutoverResponse, CutoverCreate, CutoverUpdate, CutoverListParams, ServiceResponse, ApprovalStatus } from '../types';
import { APPROVAL_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CutoversPage() {
  const [searchParams] = useSearchParams();
  const [cutovers, setCutovers] = useState<CutoverResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialApproval = searchParams.get('approval_status') as ApprovalStatus | null;
  const [filters, setFilters] = useState<CutoverListParams>({
    page: 1,
    page_size: 20,
    approval_status: initialApproval || undefined,
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<CutoverResponse | null>(null);
  const [formData, setFormData] = useState<CutoverCreate>({
    service_id: '',
    scheduled_date: '',
    requested_by: '',
  });
  const [editFormData, setEditFormData] = useState<CutoverUpdate>({});
  useEffect(() => {
    const loadServices = async () => {
      try {
        const data = await list_services({ page_size: 100 });
        setServices(data.items);
      } catch (e) {
        console.error('Failed to load services', e);
      }
    };
    loadServices();
  }, []);
  const loadData = async (params: CutoverListParams) => {
    setLoading(true);
    try {
      const data = await list_cutovers(params);
      setCutovers(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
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
  const handleCreate = async () => {
    try {
      await create_cutover(formData);
      setToast('Cutover request created successfully');
      setModalOpen(false);
      setFormData({ service_id: '', scheduled_date: '', requested_by: '' });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_cutover(editItem.id, editFormData);
      setToast('Cutover updated successfully');
      setEditItem(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: CutoverResponse) => {
    if (!window.confirm('Delete this cutover request?')) return;
    try {
      await delete_cutover(item.id);
      setToast('Cutover deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: CutoverResponse) => {
    setEditItem(item);
    setEditFormData({
      scheduled_date: item.scheduled_date,
      approval_status: item.approval_status,
      approved_by: item.approved_by,
      justification: item.justification,
      rollback_plan: item.rollback_plan,
      rejection_reason: item.rejection_reason,
    });
  };
  const handleApprove = async (item: CutoverResponse) => {
    const approvedBy = window.prompt('Approved by:');
    if (!approvedBy) return;
    try {
      await update_cutover(item.id, { approval_status: 'approved', approved_by: approvedBy });
      setToast('Cutover approved');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleReject = async (item: CutoverResponse) => {
    const reason = window.prompt('Rejection reason:');
    if (!reason) return;
    try {
      await update_cutover(item.id, { approval_status: 'rejected', rejection_reason: reason });
      setToast('Cutover rejected');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getApprovalPillClass = (status: ApprovalStatus) => {
    if (status === 'pending') return 'pill-result-pending';
    if (status === 'approved') return 'pill-approved';
    return 'pill-fail';
  };
  const columns: Column<CutoverResponse>[] = [
    { key: 'service_name', header: 'Service', render: (v) => String(v || '-') },
    { key: 'scheduled_date', header: 'Scheduled', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'requested_by', header: 'Requested By' },
    {
      key: 'approval_status',
      header: 'Status',
      render: (v) => <span className={`pill ${getApprovalPillClass(v as ApprovalStatus)}`}>{String(v)}</span>,
    },
    { key: 'approved_by', header: 'Approved By', render: (v) => String(v || '-') },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Cutover Requests</h1>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Request Cutover</button>
      </div>
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.service_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, service_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Services</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.approval_status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, approval_status: (e.target.value || undefined) as ApprovalStatus | undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {APPROVAL_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <p>Error: {error}</p>
        ) : (
          <>
            <DataTable
              data={cutovers}
              columns={columns}
              onEdit={openEdit}
              onDelete={handleDelete}
              extraActions={(item) =>
                item.approval_status === 'pending' ? (
                  <>
                    <button className="btn btn-sm btn-primary" onClick={() => handleApprove(item)}>Approve</button>
                    <button className="btn btn-sm btn-danger" onClick={() => handleReject(item)}>Reject</button>
                  </>
                ) : null
              }
            />
            <div className="pagination">
              <span className="pagination-info">Showing {cutovers.length} of {total} cutovers</span>
              <div className="pagination-buttons">
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={filters.page === 1}
                  onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <span style={{ padding: '6px 12px' }}>Page {filters.page} of {totalPages}</span>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Request Cutover</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">Service</label>
                <select
                  className="form-select"
                  value={formData.service_id}
                  onChange={(e) => setFormData((f) => ({ ...f, service_id: e.target.value }))}
                >
                  <option value="">Select a service</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label form-required">Scheduled Date</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={formData.scheduled_date ? formData.scheduled_date.slice(0, 16) : ''}
                  onChange={(e) => setFormData((f) => ({ ...f, scheduled_date: e.target.value ? new Date(e.target.value).toISOString() : '' }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Requested By</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.requested_by}
                  onChange={(e) => setFormData((f) => ({ ...f, requested_by: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Justification</label>
                <textarea
                  className="form-textarea"
                  value={formData.justification || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, justification: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Rollback Plan</label>
                <textarea
                  className="form-textarea"
                  value={formData.rollback_plan || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, rollback_plan: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Submit Request</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Cutover</h3>
              <button className="icon-btn" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Service</label>
                <input type="text" className="form-input" value={editItem.service_name || ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled Date</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={editFormData.scheduled_date ? editFormData.scheduled_date.slice(0, 16) : ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, scheduled_date: e.target.value ? new Date(e.target.value).toISOString() : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Approval Status</label>
                <select
                  className="form-select"
                  value={editFormData.approval_status || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, approval_status: e.target.value as ApprovalStatus }))}
                >
                  {APPROVAL_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Approved By</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.approved_by || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, approved_by: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Justification</label>
                <textarea
                  className="form-textarea"
                  value={editFormData.justification || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, justification: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Rollback Plan</label>
                <textarea
                  className="form-textarea"
                  value={editFormData.rollback_plan || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, rollback_plan: e.target.value }))}
                />
              </div>
              {editFormData.approval_status === 'rejected' && (
                <div className="form-group">
                  <label className="form-label">Rejection Reason</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editFormData.rejection_reason || ''}
                    onChange={(e) => setEditFormData((f) => ({ ...f, rejection_reason: e.target.value }))}
                  />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'toast-error' : ''}`}>{toast}</div>}
    </div>
  );
}