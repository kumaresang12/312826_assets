import { useState } from 'react';
import { process_receipt_ocr } from '../api-client';

export default function OcrPage() {
  const [receiptId, setReceiptId] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const handleProcessOcr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptId.trim()) {
      setToast('Please enter a receipt ID');
      return;
    }

    setLoading(true);
    try {
      const response = await process_receipt_ocr(receiptId);
      setResult(response);
      setToast('OCR processing completed');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const classes = {
      processing: 'badge-warning',
      completed: 'badge-success',
      failed: 'badge-error'
    };
    return (
      <span className={`badge ${classes[status as keyof typeof classes] || 'badge-secondary'}`}>
        {status}
      </span>
    );
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">OCR Processing</h1>
      </div>

      <div className="card" style={{ maxWidth: '600px' }}>
        <div className="card-header">
          <h3 className="card-title">Process Receipt OCR</h3>
        </div>
        <div className="card-body">
          <form onSubmit={handleProcessOcr}>
            <div className="form-group">
              <label className="form-label">Receipt ID *</label>
              <input
                type="text"
                className="form-control"
                value={receiptId}
                onChange={(e) => setReceiptId(e.target.value)}
                placeholder="Enter the receipt ID to process"
                required
              />
              <small style={{ color: 'var(--text-secondary)' }}>
                You can find the receipt ID in the receipts list
              </small>
            </div>
            
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={loading}
              style={{ width: '100%' }}
            >
              {loading ? 'Processing OCR...' : 'Process OCR'}
            </button>
          </form>
        </div>
      </div>

      {result && (
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h3 className="card-title">OCR Result</h3>
          </div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">Status</label>
              <div>{getStatusBadge(result.status)}</div>
            </div>
            
            {result.extracted_data && (
              <div className="form-group">
                <label className="form-label">Extracted Data</label>
                <pre style={{ 
                  background: 'var(--surface)', 
                  padding: '1rem', 
                  borderRadius: 'var(--radius)',
                  fontSize: '0.875rem',
                  overflow: 'auto'
                }}>
                  {JSON.stringify(result.extracted_data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: '2rem' }}>
        <div className="card-header">
          <h3 className="card-title">About OCR Processing</h3>
        </div>
        <div className="card-body">
          <ul style={{ marginLeft: '1.5rem' }}>
            <li>OCR (Optical Character Recognition) extracts text and data from receipt images</li>
            <li>The process may take a few minutes depending on image complexity</li>
            <li>Extracted data can include merchant name, total amount, date, and itemized purchases</li>
            <li>Processing status will be updated in real-time</li>
            <li>Failed processing may be due to poor image quality or unsupported receipt format</li>
          </ul>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') || toast.includes('completed') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}