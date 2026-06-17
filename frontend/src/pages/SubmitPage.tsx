import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_claim, update_claim, submit_claim, list_documents, create_document, delete_document } from '../api-client';
import type { ClaimResponse, ClaimUpdate, DocumentResponse, DocumentCreate } from '../types';
import { CLAIM_TYPE_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editForm, setEditForm] = useState<ClaimUpdate>({});
  const [docForm, setDocForm] = useState<Omit<DocumentCreate, 'claim_id'>>({
    file_name: '',
    file_url: '',
    document_type: 'receipt',
    description: ''
  });

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [c, d] = await Promise.all([get_claim(id), list_documents({ claim_id: id })]);
      setClaim(c);
      setDocuments(d.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSubmitClaim = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await submit_claim(id);
      setClaim(updated);
      setToast('Claim submitted for review');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_claim(id, editForm);
      setClaim(updated);
      setShowEditModal(false);
      setToast('Claim updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddDocument = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const doc = await create_document({ ...docForm, claim_id: id });
      setDocuments(d => [...d, doc]);
      setShowDocModal(false);
      setDocForm({ file_name: '', file_url: '', document_type: 'receipt', description: '' });
      setToast('Document added');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDoc = async (doc: DocumentResponse) => {
    if (!window.confirm(`Delete document ${doc.file_name}?`)) return;
    try {
      await delete_document(doc.id);
      setDocuments(d => d.filter(x => x.id !== doc.id));
      setToast('Document deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = () => {
    if (!claim) return;
    setEditForm({
      claim_type: claim.claim_type,
      incident_date: claim.incident_date,
      description: claim.description,
      amount: claim.amount
    });
    setShowEditModal(true);
  };

  const getStatusPill = (status: string) => {
    const map: Record<string, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
      approved: 'pill-green', rejected: 'pill-red', paid: 'pill-purple'
    };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };

  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const docColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v).replace('_', ' ')}</span> },
    { key: 'description', header: 'Description', render: v => String(v || '-') },
    { key: 'created_at', header: 'Uploaded', render: v => formatDate(String(v)) }
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!claim) return <div className="empty-state">Claim not found</div>;

  return (
    <div>
      <button className="back-link" onClick={() => navigate('/claims')}>← Back to Claims</button>
      <div className="page-header">
        <h1 className="page-title">Claim {claim.claim_number}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {claim.status === 'draft' && (
            <>
              <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
              <button className="btn btn-success" onClick={handleSubmitClaim} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Claim'}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(claim.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Policyholder</div>
            <div className="detail-value">{claim.policyholder_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Claim Type</div>
            <div className="detail-value" style={{ textTransform: 'capitalize' }}>{claim.claim_type}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Amount</div>
            <div className="detail-value">{formatCurrency(claim.amount)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Incident Date</div>
            <div className="detail-value">{formatDate(claim.incident_date)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{formatDate(claim.created_at)}</div>
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Description</div>
          <div className="detail-value">{claim.description}</div>
        </div>
      </div>
      <div className="page-header">
        <h2 className="section-title" style={{ margin: 0 }}>Documents</h2>
        <button className="btn btn-primary" onClick={() => setShowDocModal(true)}>+ Add Document</button>
      </div>
      <div className="card">
        <DataTable
          data={documents}
          columns={docColumns}
          actions={(row) => (
            <button className="icon-btn danger" onClick={() => handleDeleteDoc(row)} title="Delete">🗑️</button>
          )}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Claim</h2>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Claim Type</label>
                <select className="form-select" value={editForm.claim_type} onChange={e => setEditForm(f => ({ ...f, claim_type: e.target.value as ClaimUpdate['claim_type'] }))}>
                  {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Incident Date</label>
                <input type="date" className="form-input" value={editForm.incident_date} onChange={e => setEditForm(f => ({ ...f, incident_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Amount</label>
                <input type="number" step="0.01" min="0.01" className="form-input" value={editForm.amount} onChange={e => setEditForm(f => ({ ...f, amount: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Document</h2>
              <button className="icon-btn" onClick={() => setShowDocModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">File Name</label>
                <input type="text" className="form-input" value={docForm.file_name} onChange={e => setDocForm(f => ({ ...f, file_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">File URL</label>
                <input type="text" className="form-input" value={docForm.file_url} onChange={e => setDocForm(f => ({ ...f, file_url: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Document Type</label>
                <select className="form-select" value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value as DocumentCreate['document_type'] }))}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={docForm.description} onChange={e => setDocForm(f => ({ ...f, description: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddDocument} disabled={submitting}>{submitting ? 'Adding...' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}