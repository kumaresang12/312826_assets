import React, { useState, useEffect } from 'react';
import { ExpenseCreateRequest, EXPENSE_CATEGORY_OPTIONS } from '../types';
import { create_expense, upload_receipt } from '../api-client';

function SubmitPage() {
  const [form, setForm] = useState<ExpenseCreateRequest>({
    category: 'other',
    amount: 0,
    currency: 'USD',
    date: new Date().toISOString().split('T')[0],
    description: '',
    receipt_ids: []
  });
  const [submitting, setSubmitting] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [uploadedReceipts, setUploadedReceipts] = useState<Array<{ id: string; filename: string }>>([]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      await create_expense(form);
      setToast('Expense submitted successfully!');
      setForm({
        category: 'other',
        amount: 0,
        currency: 'USD',
        date: new Date().toISOString().split('T')[0],
        description: '',
        receipt_ids: []
      });
      setUploadedReceipts([]);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (form.receipt_ids && form.receipt_ids.length >= 3) {
      setToast('Maximum 3 receipts allowed');
      return;
    }

    setUploadingReceipt(true);
    try {
      const receipt = await upload_receipt(file);
      setForm(prev => ({
        ...prev,
        receipt_ids: [...(prev.receipt_ids || []), receipt.id]
      }));
      setUploadedReceipts(prev => [...prev, { id: receipt.id, filename: receipt.filename }]);
      setToast('Receipt uploaded successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUploadingReceipt(false);
    }
  };

  const removeReceipt = (receiptId: string) => {
    setForm(prev => ({
      ...prev,
      receipt_ids: (prev.receipt_ids || []).filter(id => id !== receiptId)
    }));
    setUploadedReceipts(prev => prev.filter(r => r.id !== receiptId));
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Submit New Expense</h1>
        <p className="page-subtitle">Create and submit an expense report</p>
      </div>

      <div className="card" style={{ maxWidth: '600px' }}>
        <div className="card-header">
          <h2 className="card-title">Expense Details</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-control form-select"
                value={form.category}
                onChange={(e) => setForm(prev => ({
                  ...prev,
                  category: e.target.value as ExpenseCreateRequest['category']
                }))}
                required
              >
                {EXPENSE_CATEGORY_OPTIONS.map(category => (
                  <option key={category} value={category}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Amount *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max="99999.99"
                className="form-control"
                value={form.amount}
                onChange={(e) => setForm(prev => ({
                  ...prev,
                  amount: Number(e.target.value)
                }))}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Currency</label>
              <input
                type="text"
                className="form-control"
                value={form.currency}
                onChange={(e) => setForm(prev => ({
                  ...prev,
                  currency: e.target.value
                }))}
                maxLength={3}
                placeholder="USD"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Date *</label>
              <input
                type="date"
                className="form-control"
                value={form.date}
                onChange={(e) => setForm(prev => ({
                  ...prev,
                  date: e.target.value
                }))}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description *</label>
              <textarea
                className="form-control"
                rows={4}
                value={form.description}
                onChange={(e) => setForm(prev => ({
                  ...prev,
                  description: e.target.value
                }))}
                maxLength={500}
                placeholder="Describe your expense..."
                required
              />
              <small style={{ color: 'var(--gray-500)' }}>
                {form.description.length}/500 characters
              </small>
            </div>

            <div className="form-group">
              <label className="form-label">Receipt Upload</label>
              <input
                type="file"
                className="form-control"
                accept="image/*,.pdf"
                onChange={handleFileUpload}
                disabled={uploadingReceipt || (form.receipt_ids && form.receipt_ids.length >= 3)}
              />
              <small style={{ color: 'var(--gray-500)' }}>
                Upload up to 3 receipts (images or PDF files). {uploadingReceipt && 'Uploading...'}
              </small>
              
              {uploadedReceipts.length > 0 && (
                <div style={{ marginTop: '1rem' }}>
                  <strong>Uploaded Receipts:</strong>
                  {uploadedReceipts.map(receipt => (
                    <div key={receipt.id} className="receipt-preview">
                      <span className="receipt-name">{receipt.filename}</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => removeReceipt(receipt.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '2rem' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || uploadingReceipt}
              >
                {submitting ? 'Submitting...' : 'Submit Expense'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setForm({
                    category: 'other',
                    amount: 0,
                    currency: 'USD',
                    date: new Date().toISOString().split('T')[0],
                    description: '',
                    receipt_ids: []
                  });
                  setUploadedReceipts([]);
                }}
              >
                Clear Form
              </button>
            </div>
          </form>
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default SubmitPage;