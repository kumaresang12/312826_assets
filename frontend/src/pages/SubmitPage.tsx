import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_categories, create_expense, get_presigned_upload_url } from '../api-client';
import type { CategoryResponse, ExpenseCreateRequest, ContentType } from '../types';
export default function SubmitPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [form, setForm] = useState<ExpenseCreateRequest>({ expense_date: '', category_id: '', amount: 0, description: '', business_purpose: '', receipt_url: null, receipt_filename: null, is_draft: false });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await get_categories({ is_active: true, page_size: 100 });
        setCategories(res.items);
      } catch { /* ignore */ }
    };
    loadCategories();
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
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
  const handleSubmit = async (isDraft: boolean) => {
    if (!form.expense_date || !form.category_id || form.amount <= 0 || !form.description || !form.business_purpose) {
      setToast({ type: 'error', message: 'Please fill all required fields' });
      return;
    }
    setSaving(true);
    try {
      await create_expense({ ...form, is_draft: isDraft });
      setToast({ type: 'success', message: isDraft ? 'Draft saved' : 'Expense submitted' });
      navigate('/expenses');
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setSaving(false);
  };
  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">New Expense</h1>
      </div>
      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Expense Date *</label>
            <input type="date" className="form-input" value={form.expense_date} onChange={e => setForm({ ...form, expense_date: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Category *</label>
            <select className="form-select" value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })} required>
              <option value="">Select category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Amount *</label>
          <input type="number" className="form-input" value={form.amount || ''} onChange={e => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} min="0.01" max="999999.99" step="0.01" required />
        </div>
        <div className="form-group">
          <label className="form-label">Description *</label>
          <input type="text" className="form-input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={500} required />
        </div>
        <div className="form-group">
          <label className="form-label">Business Purpose *</label>
          <textarea className="form-textarea" value={form.business_purpose} onChange={e => setForm({ ...form, business_purpose: e.target.value })} maxLength={1000} required />
        </div>
        <div className="form-group">
          <label className="form-label">Receipt (PDF, JPG, PNG - max 5MB)</label>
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
              <p>Click to upload or drag and drop</p>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/expenses')}>Cancel</button>
          <button className="btn btn-secondary" onClick={() => handleSubmit(true)} disabled={saving || uploading}>
            {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <button className="btn btn-primary" onClick={() => handleSubmit(false)} disabled={saving || uploading}>
            {saving ? 'Submitting...' : 'Submit'}
          </button>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}