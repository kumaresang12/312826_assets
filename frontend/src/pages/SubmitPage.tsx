import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_vendor, update_vendor, submit_vendor, list_documents, create_document, delete_document } from '../api-client';
import type { VendorResponse, VendorUpdate, DocumentResponse, DocumentCreate } from '../types';
import { PAYMENT_TERMS_OPTIONS, DOCUMENT_CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusClass(status: string): string {
  switch (status) {
    case 'DRAFT': return 'pill-gray';
    case 'SUBMITTED': return 'pill-blue';
    case 'UNDER_REVIEW': return 'pill-yellow';
    case 'APPROVED': return 'pill-green';
    case 'REJECTED': return 'pill-red';
    default: return 'pill-gray';
  }
}
function getRiskClass(tier: string | null): string {
  switch (tier) {
    case 'LOW': return 'pill-green';
    case 'MEDIUM': return 'pill-yellow';
    case 'HIGH': return 'pill-orange';
    case 'CRITICAL': return 'pill-red';
    default: return 'pill-gray';
  }
}
function getDocStatusClass(status: string): string {
  switch (status) {
    case 'PENDING': return 'pill-yellow';
    case 'VALIDATED': return 'pill-green';
    case 'REJECTED': return 'pill-red';
    case 'EXPIRED': return 'pill-gray';
    default: return 'pill-gray';
  }
}
export default function VendorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [vendor, setVendor] = useState<VendorResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editData, setEditData] = useState<VendorUpdate>({});
  const [docForm, setDocForm] = useState<DocumentCreate>({
    vendor_id: id || '',
    category: 'OTHER',
    document_type: '',
    file_name: '',
    file_url: '',
  });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [v, d] = await Promise.all([
        get_vendor(id),
        list_documents({ vendor_id: id }),
      ]);
      setVendor(v);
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
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_vendor(id, editData);
      setShowEdit(false);
      setToast('Vendor updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleSubmitForReview = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await submit_vendor(id);
      setToast('Vendor submitted for review');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleAddDocument = async () => {
    setSubmitting(true);
    try {
      await create_document({ ...docForm, vendor_id: id || '' });
      setShowAddDoc(false);
      setToast('Document added');
      setDocForm({ vendor_id: id || '', category: 'OTHER', document_type: '', file_name: '', file_url: '' });
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteDoc = async (doc: DocumentResponse) => {
    if (!window.confirm(`Delete document "${doc.file_name}"?`)) return;
    try {
      await delete_document(doc.id);
      setToast('Document deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = () => {
    if (!vendor) return;
    setEditData({
      company_name: vendor.company_name,
      contact_name: vendor.contact_name,
      contact_email: vendor.contact_email,
      contact_phone: vendor.contact_phone,
      address_line_1: vendor.address_line_1,
      city: vendor.city,
      state: vendor.state,
      zip_code: vendor.zip_code,
      industry: vendor.industry,
      payment_terms: vendor.payment_terms,
    });
    setShowEdit(true);
  };
  const docColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'category', header: 'Category' },
    { key: 'document_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (val) => <span className={`pill ${getDocStatusClass(val as string)}`}>{val as string}</span> },
    { key: 'expiry_date', header: 'Expiry', render: (val) => val ? new Date(val as string).toLocaleDateString() : '-' },
    { key: 'created_at', header: 'Created', render: (val) => new Date(val as string).toLocaleDateString() },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading vendor details...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!vendor) return <div className="card">Vendor not found</div>;
  return (
    <div>
      <button className="back-link" onClick={() => navigate('/vendors')}>← Back to Vendors</button>
      <div className="page-header">
        <h1 className="page-title">{vendor.company_name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          {vendor.status === 'DRAFT' && (
            <button className="btn btn-primary" onClick={handleSubmitForReview} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit for Review'}
            </button>
          )}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Vendor ID</div>
            <div className="detail-value">{vendor.vendor_id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${getStatusClass(vendor.status)}`}>{vendor.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Risk Tier</div>
            <div className="detail-value">{vendor.risk_tier ? <span className={`pill ${getRiskClass(vendor.risk_tier)}`}>{vendor.risk_tier}</span> : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Risk Score</div>
            <div className="detail-value">{vendor.risk_score ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Tax ID</div>
            <div className="detail-value">{vendor.tax_id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Business Type</div>
            <div className="detail-value">{vendor.business_type.replace('_', ' ')}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Industry</div>
            <div className="detail-value">{vendor.industry || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Payment Terms</div>
            <div className="detail-value">{vendor.payment_terms}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Contact Name</div>
            <div className="detail-value">{vendor.contact_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Contact Email</div>
            <div className="detail-value">{vendor.contact_email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Contact Phone</div>
            <div className="detail-value">{vendor.contact_phone}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Address</div>
            <div className="detail-value">{[vendor.address_line_1, vendor.city, vendor.state, vendor.zip_code].filter(Boolean).join(', ') || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Bank Name</div>
            <div className="detail-value">{vendor.bank_name || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(vendor.created_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
        <h2 className="section-title">Documents</h2>
        <button className="btn btn-primary" onClick={() => setShowAddDoc(true)}>+ Add Document</button>
      </div>
      <div className="card">
        <DataTable<DocumentResponse>
          data={documents}
          columns={docColumns}
          actions={(row) => (
            <button className="btn-icon" onClick={() => handleDeleteDoc(row)} title="Delete">🗑️</button>
          )}
        />
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Vendor</h2>
              <button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Company Name</label>
                <input className="form-input" value={editData.company_name || ''} onChange={e => setEditData(d => ({ ...d, company_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Name</label>
                <input className="form-input" value={editData.contact_name || ''} onChange={e => setEditData(d => ({ ...d, contact_name: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Contact Email</label>
                <input className="form-input" type="email" value={editData.contact_email || ''} onChange={e => setEditData(d => ({ ...d, contact_email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input className="form-input" value={editData.contact_phone || ''} onChange={e => setEditData(d => ({ ...d, contact_phone: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" value={editData.address_line_1 || ''} onChange={e => setEditData(d => ({ ...d, address_line_1: e.target.value }))} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-input" value={editData.city || ''} onChange={e => setEditData(d => ({ ...d, city: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input className="form-input" value={editData.state || ''} onChange={e => setEditData(d => ({ ...d, state: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">ZIP</label>
                <input className="form-input" value={editData.zip_code || ''} onChange={e => setEditData(d => ({ ...d, zip_code: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Industry</label>
                <input className="form-input" value={editData.industry || ''} onChange={e => setEditData(d => ({ ...d, industry: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Terms</label>
                <select className="form-select" value={editData.payment_terms || 'NET_30'} onChange={e => setEditData(d => ({ ...d, payment_terms: e.target.value as VendorUpdate['payment_terms'] }))}>
                  {PAYMENT_TERMS_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAddDoc && (
        <div className="modal-overlay" onClick={() => setShowAddDoc(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Document</h2>
              <button className="btn-icon" onClick={() => setShowAddDoc(false)}>✕</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Category <span className="required">*</span></label>
                <select className="form-select" value={docForm.category} onChange={e => setDocForm(f => ({ ...f, category: e.target.value as DocumentCreate['category'] }))}>
                  {DOCUMENT_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Document Type <span className="required">*</span></label>
                <input className="form-input" placeholder="e.g., W-9, COI" value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">File Name <span className="required">*</span></label>
              <input className="form-input" value={docForm.file_name} onChange={e => setDocForm(f => ({ ...f, file_name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">File URL <span className="required">*</span></label>
              <input className="form-input" value={docForm.file_url} onChange={e => setDocForm(f => ({ ...f, file_url: e.target.value }))} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">File Size (bytes)</label>
                <input className="form-input" type="number" value={docForm.file_size_bytes || ''} onChange={e => setDocForm(f => ({ ...f, file_size_bytes: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expiry Date</label>
                <input className="form-input" type="date" value={docForm.expiry_date || ''} onChange={e => setDocForm(f => ({ ...f, expiry_date: e.target.value || null }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={docForm.notes || ''} onChange={e => setDocForm(f => ({ ...f, notes: e.target.value || null }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowAddDoc(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddDocument} disabled={submitting}>{submitting ? 'Adding...' : 'Add Document'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}