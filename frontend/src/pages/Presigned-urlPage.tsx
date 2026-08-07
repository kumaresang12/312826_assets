import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_expense, update_expense, submit_expense, get_categories, get_presigned_upload_url } from '../api-client';
import type { ExpenseResponse, ExpenseUpdateRequest, CategoryResponse, ContentType } from '../types';
export default function PresignedUrlPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [expense, setExpense] = useState<ExpenseResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<ExpenseUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadExpense = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const exp = await get_expense(id);
      setExpense(exp);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setLoading(false);
  };
  const loadCategories = async () => {
    try {
      const res = await get_categories({ is_active: true, page_size: 100 });
      setCategories(res.items);
    } catch { /* ignore */ }
  };
  useEffect(() => { loadExpense(); loadCategories(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { 'Draft': 'pill-gray', 'Pending Approval': 'pill-yellow', 'Approved': 'pill-green', 'Rejected': 'pill-red', 'Paid': 'pill-blue' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const openEdit = () => {
    if (!expense) return;
    setForm({
      expense_date: expense.expense_date,
      category_id: expense.category_id,
      amount: expense.amount,
      description: expense.description,
      business_purpose: expense.business_purpose,
      receipt_url: expense.receipt_url,
      receipt_filename: expense.receipt_filename
    });
    setShowEditModal(true);
  };
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      setToast({ type: 'error', message: 'Only PDF, JPG, PNG files are allowed' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setToast({ type: 'error', message: 'File size must be less than 5MB' });
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    try {
      const presigned = await get_presigned_upload_url({ filename: file.name, content_type: file.type as ContentType });
      const xhr = new XMLHttpRequest();
      xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) setUploadProgress(Math.round((ev.loaded / ev.total) * 100)); };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          setForm({ ...form, receipt_url: presigned.file_key, receipt_filename: file.name });
          setToast({ type: 'success', message: 'File uploaded' });
        } else {
          setToast({ type: 'error', message: 'Upload failed' });
        }
        setUploading(false);
      };
      xhr.onerror = () => { setToast({ type: 'error', message: 'Upload failed' }); setUploading(false); };
      xhr.open('PUT', presigned.upload_url);
      xhr.setRequestHeader('Content-Type', file.type);
      xhr.send(file);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
      setUploading(false);
    }
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_expense(id, form);
      setToast({ type: 'success', message: 'Expense updated' });
      setShowEditModal(false);
      loadExpense();
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setSaving(false);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await submit_expense(id);
      setToast({ type: 'success', message: 'Expense submitted for approval' });
      loadExpense();
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setSubmitting(false);
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!expense) return <div className="empty-state"><p>Expense not found</p></div>;
  return (
    <div>
      <div className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{expense.expense_number}</h1>
          {getStatusPill(expense.status)}
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {expense.status === 'Draft' && (
            <>
              <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit for Approval'}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div>
            <div className="form-label">Date</div>
            <div>{formatDate(expense.expense_date)}</div>
          </div>
          <div>
            <div className="form-label">Category</div>
            <div>{expense.category_name}</div>
          </div>
          <div>
            <div className="form-label">Amount</div>
            <div className="amount" style={{ fontSize: '1.25rem' }}>{formatCurrency(expense.amount)}</div>
          </div>
          <div>
            <div className="form-label">Submitter</div>
            <div>{expense.submitter_name}</div>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <div className="form-label">Description</div>
            <div>{expense.description}</div>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <div className="form-label">Business Purpose</div>
            <div>{expense.business_purpose}</div>
          </div>
          {expense.receipt_url && (
            <div style={{ gridColumn: '1 / -1' }}>
              <div className="form-label">Receipt</div>
              <a href={expense.receipt_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                📎 {expense.receipt_filename || 'Download Receipt'}
              </a>
            </div>
          )}
        </div>
      </div>
      {(expense.reviewer_name || expense.rejection_reason) && (
        <div className="card">
          <div className="card-title">Review Details</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
            {expense.reviewer_name && (
              <>
                <div>
                  <div className="form-label">Reviewed By</div>
                  <div>{expense.reviewer_name}</div>
                </div>
                <div>
                  <div className="form-label">Reviewed At</div>
                  <div>{expense.reviewed_at ? formatDate(expense.reviewed_at) : '—'}</div>
                </div>
              </>
            )}
            {expense.reviewer_comment && (
              <div style={{ gridColumn: '1 / -1' }}>
                <div className="form-label">Comment</div>
                <div>{expense.reviewer_comment}</div>
              </div>
            )}
            {expense.rejection_reason && (
              <div style={{ gridColumn: '1 / -1' }}>
                <div className="form-label">Rejection Reason</div>
                <div style={{ color: 'var(--danger)' }}>{expense.rejection_reason}</div>
              </div>
            )}
          </div>
        </div>
      )}
      {expense.paid_at && (
        <div className="card">
          <div className="card-title">Payment Details</div>
          <div style={{ marginTop: '1rem' }}>
            <div className="form-label">Paid At</div>
            <div>{formatDate(expense.paid_at)}</div>
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Expense</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Expense Date *</label>
                  <input type="date" className="form-input" value={form.expense_date || ''} onChange={e => setForm({ ...form, expense_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select className="form-select" value={form.category_id || ''} onChange={e => setForm({ ...form, category_id: e.target.value })} required>
                    <option value="">Select category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input type="number" className="form-input" value={form.amount || ''} onChange={e => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} min="0.01" max="999999.99" step="0.01" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <input type="text" className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={500} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Business Purpose *</label>
                  <textarea className="form-textarea" value={form.business_purpose || ''} onChange={e => setForm({ ...form, business_purpose: e.target.value })} maxLength={1000} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Receipt</label>
                  <div className="file-upload">
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileChange} disabled={uploading} />
                    {uploading ? (
                      <div>
                        <p>Uploading... {uploadProgress}%</p>
                        <div className="progress-bar"><div className="progress-fill" style={{ width: `${uploadProgress}%` }} /></div>
                      </div>
                    ) : form.receipt_filename ? (
                      <p>📎 {form.receipt_filename}</p>
                    ) : (
                      <p>Click to upload</p>
                    )}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || uploading}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}