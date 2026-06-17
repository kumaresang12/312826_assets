import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_claim, update_claim, assign_claim, update_claim_status, list_documents, upload_document, delete_document, list_assessments, create_assessment, list_users } from '../api-client';
import { CLAIM_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS, ASSESSMENT_TYPE_OPTIONS, DAMAGE_SEVERITY_OPTIONS } from '../types';
import type { ClaimResponse, ClaimUpdate, DocumentResponse, DocumentCreate, AssessmentResponse, AssessmentCreate, UserResponse, ClaimStatus, DocumentType, AssessmentType, DamageSeverity } from '../types';

export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [assessments, setAssessments] = useState<AssessmentResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showAssessmentModal, setShowAssessmentModal] = useState(false);
  const [editForm, setEditForm] = useState<ClaimUpdate>({});
  const [assignUserId, setAssignUserId] = useState('');
  const [statusForm, setStatusForm] = useState<{ status: ClaimStatus; notes: string }>({ status: 'submitted', notes: '' });
  const [docForm, setDocForm] = useState<DocumentCreate>({ claim_id: '', file_name: '', document_type: 'photo', file_url: '' });
  const [assessForm, setAssessForm] = useState<AssessmentCreate>({ claim_id: '', assessment_type: 'initial', damage_description: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadClaim = async () => {
    if (!id) return;
    try {
      const data = await get_claim(id);
      setClaim(data);
      setEditForm({ loss_date: data.loss_date, loss_location: data.loss_location || '', description: data.description, estimated_amount: data.estimated_amount || undefined });
      setStatusForm({ status: data.status, notes: '' });
      setAssignUserId(data.assigned_to_id || '');
      setDocForm({ ...docForm, claim_id: id });
      setAssessForm({ ...assessForm, claim_id: id });
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const loadDocuments = async () => {
    if (!id) return;
    try {
      const res = await list_documents({ claim_id: id });
      setDocuments(res.items);
    } catch (e) { /* ignore */ }
  };

  const loadAssessments = async () => {
    if (!id) return;
    try {
      const res = await list_assessments({ claim_id: id });
      setAssessments(res.items);
    } catch (e) { /* ignore */ }
  };

  const loadUsers = async () => {
    try {
      const res = await list_users({ page_size: 100 });
      setUsers(res.items.filter(u => u.role === 'claims_processor' || u.role === 'underwriter'));
    } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([loadClaim(), loadDocuments(), loadAssessments(), loadUsers()]);
      setLoading(false);
    };
    load();
  }, [id]);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (amount: number | null) => amount != null ? `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-';

  const getStatusPill = (status: ClaimStatus) => {
    const map: Record<ClaimStatus, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', assigned: 'pill-purple', in_review: 'pill-orange',
      pending_approval: 'pill-yellow', approved: 'pill-green', denied: 'pill-red',
      settlement_in_progress: 'pill-cyan', paid: 'pill-teal', closed: 'pill-gray'
    };
    return <span className={`pill ${map[status]}`}>{status.replace(/_/g, ' ')}</span>;
  };

  const docColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type' },
    { key: 'file_size', header: 'Size', render: (v) => v ? `${Math.round((v as number) / 1024)} KB` : '-' },
    { key: 'uploaded_by_name', header: 'Uploaded By', render: (v) => v || '-' },
    { key: 'created_at', header: 'Uploaded', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm btn-danger" onClick={() => handleDeleteDoc(row.id)}>Delete</button>
    )},
  ];

  const assessColumns: Column<AssessmentResponse>[] = [
    { key: 'assessment_type', header: 'Type' },
    { key: 'damage_severity', header: 'Severity', render: (v) => v || '-' },
    { key: 'recommended_amount', header: 'Recommended', render: (v) => formatCurrency(v as number | null) },
    { key: 'status', header: 'Status' },
    { key: 'assessor_name', header: 'Assessor', render: (v) => v || '-' },
    { key: 'assessment_date', header: 'Date', render: (v) => formatDate(String(v)) },
  ];

  const handleEdit = async () => {
    if (!claim) return;
    setSubmitting(true);
    try {
      await update_claim(claim.id, editForm);
      setToast('Claim updated');
      setShowEditModal(false);
      loadClaim();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async () => {
    if (!claim || !assignUserId) return;
    setSubmitting(true);
    try {
      await assign_claim(claim.id, assignUserId);
      setToast('Claim assigned');
      setShowAssignModal(false);
      loadClaim();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!claim) return;
    setSubmitting(true);
    try {
      await update_claim_status(claim.id, statusForm.status, statusForm.notes || undefined);
      setToast('Status updated');
      setShowStatusModal(false);
      loadClaim();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadDoc = async () => {
    setSubmitting(true);
    try {
      await upload_document(docForm);
      setToast('Document uploaded');
      setShowDocModal(false);
      setDocForm({ claim_id: id!, file_name: '', document_type: 'photo', file_url: '' });
      loadDocuments();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      setToast('Document deleted');
      loadDocuments();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCreateAssessment = async () => {
    setSubmitting(true);
    try {
      await create_assessment(assessForm);
      setToast('Assessment created');
      setShowAssessmentModal(false);
      setAssessForm({ claim_id: id!, assessment_type: 'initial', damage_description: '' });
      loadAssessments();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading claim details...</div>;
  if (!claim) return <div className="card">Claim not found</div>;

  return (
    <div>
      <a className="back-link" onClick={() => navigate('/claims')}>← Back to Claims</a>
      <div className="page-header">
        <h1 className="page-title">Claim {claim.claim_number}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit</button>
          <button className="btn btn-secondary" onClick={() => setShowAssignModal(true)}>Assign</button>
          <button className="btn btn-primary" onClick={() => setShowStatusModal(true)}>Update Status</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(claim.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Claim Type</div><div className="detail-value">{claim.claim_type}</div></div>
          <div className="detail-item"><div className="detail-label">Policyholder</div><div className="detail-value">{claim.policyholder_name}</div></div>
          <div className="detail-item"><div className="detail-label">Loss Date</div><div className="detail-value">{formatDate(claim.loss_date)}</div></div>
          <div className="detail-item"><div className="detail-label">Loss Location</div><div className="detail-value">{claim.loss_location || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Estimated Amount</div><div className="detail-value">{formatCurrency(claim.estimated_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{claim.assigned_to_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(claim.created_at)}</div></div>
        </div>
        <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{claim.description}</div></div>
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 className="section-title" style={{ margin: 0, border: 'none', padding: 0 }}>Documents ({documents.length})</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowDocModal(true)}>Upload Document</button>
        </div>
        <DataTable data={documents} columns={docColumns} />
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 className="section-title" style={{ margin: 0, border: 'none', padding: 0 }}>Assessments ({assessments.length})</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAssessmentModal(true)}>Add Assessment</button>
        </div>
        <DataTable data={assessments} columns={assessColumns} />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Claim</span><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Loss Date</label><input className="form-input" type="date" value={editForm.loss_date || ''} onChange={(e) => setEditForm({ ...editForm, loss_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Loss Location</label><input className="form-input" value={editForm.loss_location || ''} onChange={(e) => setEditForm({ ...editForm, loss_location: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Estimated Amount</label><input className="form-input" type="number" step="0.01" value={editForm.estimated_amount || ''} onChange={(e) => setEditForm({ ...editForm, estimated_amount: e.target.value ? Number(e.target.value) : undefined })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Assign Claim</span><button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Assign To</label><select className="form-select" value={assignUserId} onChange={(e) => setAssignUserId(e.target.value)}><option value="">Select...</option>{users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAssign} disabled={submitting || !assignUserId}>{submitting ? 'Assigning...' : 'Assign'}</button></div>
          </div>
        </div>
      )}
      {showStatusModal && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Update Status</span><button className="modal-close" onClick={() => setShowStatusModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={statusForm.status} onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value as ClaimStatus })}>{CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={statusForm.notes} onChange={(e) => setStatusForm({ ...statusForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleStatusUpdate} disabled={submitting}>{submitting ? 'Updating...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Upload Document</span><button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">File Name</label><input className="form-input" value={docForm.file_name} onChange={(e) => setDocForm({ ...docForm, file_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Document Type</label><select className="form-select" value={docForm.document_type} onChange={(e) => setDocForm({ ...docForm, document_type: e.target.value as DocumentType })}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">File URL</label><input className="form-input" value={docForm.file_url} onChange={(e) => setDocForm({ ...docForm, file_url: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><input className="form-input" value={docForm.description || ''} onChange={(e) => setDocForm({ ...docForm, description: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUploadDoc} disabled={submitting}>{submitting ? 'Uploading...' : 'Upload'}</button></div>
          </div>
        </div>
      )}
      {showAssessmentModal && (
        <div className="modal-overlay" onClick={() => setShowAssessmentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add Assessment</span><button className="modal-close" onClick={() => setShowAssessmentModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Assessment Type</label><select className="form-select" value={assessForm.assessment_type} onChange={(e) => setAssessForm({ ...assessForm, assessment_type: e.target.value as AssessmentType })}>{ASSESSMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Damage Description</label><textarea className="form-textarea" value={assessForm.damage_description} onChange={(e) => setAssessForm({ ...assessForm, damage_description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Damage Severity</label><select className="form-select" value={assessForm.damage_severity || ''} onChange={(e) => setAssessForm({ ...assessForm, damage_severity: e.target.value as DamageSeverity || undefined })}><option value="">Select...</option>{DAMAGE_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Recommended Amount</label><input className="form-input" type="number" step="0.01" value={assessForm.recommended_amount || ''} onChange={(e) => setAssessForm({ ...assessForm, recommended_amount: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Reserve Amount</label><input className="form-input" type="number" step="0.01" value={assessForm.reserve_amount || ''} onChange={(e) => setAssessForm({ ...assessForm, reserve_amount: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={assessForm.notes || ''} onChange={(e) => setAssessForm({ ...assessForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAssessmentModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateAssessment} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}