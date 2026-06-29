import { useState, useEffect } from 'react';
import { list_verifications, create_verification, update_verification, list_students } from '../api-client';
import type { VerificationResponse, VerificationCreate, VerificationUpdate, VerificationListParams, VerificationMethod, VerificationResult, StudentResponse } from '../types';
import { VERIFICATION_METHOD_OPTIONS, VERIFICATION_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function VerificationsPage() {
  const [verifications, setVerifications] = useState<VerificationResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<VerificationListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedVerification, setSelectedVerification] = useState<VerificationResponse | null>(null);
  const [createForm, setCreateForm] = useState<VerificationCreate>({ student_id: '', method: 'kba' });
  const [reviewForm, setReviewForm] = useState<VerificationUpdate>({ status: 'approved' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async (params: VerificationListParams) => {
    setLoading(true);
    try {
      const [vData, sData] = await Promise.all([list_verifications(params), list_students({ page_size: 100 })]);
      setVerifications(vData.items);
      setTotal(vData.total);
      setStudents(sData.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const openCreate = () => {
    setCreateForm({ student_id: students[0]?.id || '', method: 'kba' });
    setShowCreateModal(true);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      const created = await create_verification(createForm);
      setVerifications(v => [created, ...v]);
      setTotal(t => t + 1);
      setShowCreateModal(false);
      showToast('Verification created', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const openReview = (v: VerificationResponse) => {
    setSelectedVerification(v);
    setReviewForm({ status: 'approved', reviewer_notes: '' });
    setShowReviewModal(true);
  };
  const handleReview = async () => {
    if (!selectedVerification) return;
    setSaving(true);
    try {
      const updated = await update_verification(selectedVerification.id, reviewForm);
      setVerifications(v => v.map(x => x.id === updated.id ? updated : x));
      setShowReviewModal(false);
      showToast('Verification reviewed', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const openDetail = (v: VerificationResponse) => {
    setSelectedVerification(v);
    setShowDetailModal(true);
  };
  const getStatusPill = (status: VerificationResult) => {
    const map: Record<VerificationResult, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${map[status]}`}>{status}</span>;
  };
  const columns: Column<VerificationResponse>[] = [
    { key: 'student_name', header: 'Student Name' },
    { key: 'method', header: 'Method', render: v => <span className="pill pill-gray">{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as VerificationResult) },
    { key: 'created_at', header: 'Submitted', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'reviewed_at', header: 'Reviewed', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" title="View" onClick={() => openDetail(row)}>👁</button>
        {row.status === 'pending' && <button className="btn-icon" title="Review" onClick={() => openReview(row)}>📋</button>}
      </div>
    )},
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Verifications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Verification</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as VerificationResult || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {VERIFICATION_RESULT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <select className="filter-select" value={filters.method || ''} onChange={e => setFilters(f => ({ ...f, method: e.target.value as VerificationMethod || undefined, page: 1 }))}>
          <option value="">All Methods</option>
          {VERIFICATION_METHOD_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={verifications} columns={columns} keyField="id" loading={loading} emptyMessage="No verifications pending" />
        {total > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {verifications.length} of {total}</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Verification</h3><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Student</label>
                <select className="form-select" value={createForm.student_id} onChange={e => setCreateForm({ ...createForm, student_id: e.target.value })}>
                  <option value="">Select student...</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label required">Method</label>
                <select className="form-select" value={createForm.method} onChange={e => setCreateForm({ ...createForm, method: e.target.value as VerificationMethod })}>
                  {VERIFICATION_METHOD_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                </select>
              </div>
              {createForm.method === 'kba' && (
                <div className="form-group"><label className="form-label">SSN Last 4</label><input className="form-input" maxLength={4} value={createForm.ssn_last_four || ''} onChange={e => setCreateForm({ ...createForm, ssn_last_four: e.target.value || null })} /></div>
              )}
              {createForm.method === 'photo_id' && (
                <div className="form-group"><label className="form-label">Document URL</label><input className="form-input" value={createForm.document_url || ''} onChange={e => setCreateForm({ ...createForm, document_url: e.target.value || null })} /></div>
              )}
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm({ ...createForm, notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving || !createForm.student_id} onClick={handleCreate}>{saving ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showReviewModal && selectedVerification && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Review Verification</h3><button className="modal-close" onClick={() => setShowReviewModal(false)}>×</button></div>
            <div className="modal-body">
              <p><strong>Student:</strong> {selectedVerification.student_name}</p>
              <p><strong>Method:</strong> {selectedVerification.method.replace('_', ' ')}</p>
              {selectedVerification.document_url && <p><strong>Document:</strong> <a href={selectedVerification.document_url} target="_blank" rel="noopener noreferrer">View</a></p>}
              {selectedVerification.notes && <p><strong>Notes:</strong> {selectedVerification.notes}</p>}
              <div className="form-group" style={{ marginTop: '1rem' }}><label className="form-label required">Decision</label>
                <select className="form-select" value={reviewForm.status || 'approved'} onChange={e => setReviewForm({ ...reviewForm, status: e.target.value as VerificationResult })}>
                  <option value="approved">Approve</option>
                  <option value="rejected">Reject</option>
                </select>
              </div>
              <div className="form-group"><label className="form-label">Reviewer Notes</label><textarea className="form-textarea" value={reviewForm.reviewer_notes || ''} onChange={e => setReviewForm({ ...reviewForm, reviewer_notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleReview}>{saving ? 'Submitting...' : 'Submit Review'}</button></div>
          </div>
        </div>
      )}
      {showDetailModal && selectedVerification && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Verification Details</h3><button className="modal-close" onClick={() => setShowDetailModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><label>Student</label><p>{selectedVerification.student_name}</p></div>
                <div className="detail-item"><label>Method</label><p>{selectedVerification.method.replace('_', ' ')}</p></div>
                <div className="detail-item"><label>Status</label><p>{getStatusPill(selectedVerification.status)}</p></div>
                <div className="detail-item"><label>Submitted</label><p>{new Date(selectedVerification.created_at).toLocaleString()}</p></div>
                {selectedVerification.document_url && <div className="detail-item"><label>Document</label><p><a href={selectedVerification.document_url} target="_blank" rel="noopener noreferrer">View Document</a></p></div>}
                {selectedVerification.notes && <div className="detail-item"><label>Notes</label><p>{selectedVerification.notes}</p></div>}
                {selectedVerification.reviewer_notes && <div className="detail-item"><label>Reviewer Notes</label><p>{selectedVerification.reviewer_notes}</p></div>}
                {selectedVerification.reviewed_at && <div className="detail-item"><label>Reviewed At</label><p>{new Date(selectedVerification.reviewed_at).toLocaleString()}</p></div>}
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}