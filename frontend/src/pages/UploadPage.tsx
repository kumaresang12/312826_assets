import { useState } from 'react';
import { upload_receipt } from '../api-client';

export default function UploadPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [expenseId, setExpenseId] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setToast('Please select a file');
      return;
    }

    setLoading(true);
    try {
      await upload_receipt(selectedFile, expenseId || undefined);
      setToast('Receipt uploaded successfully');
      setSelectedFile(null);
      setExpenseId('');
      // Reset file input
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Upload Receipt</h1>
      </div>

      <div className="card" style={{ maxWidth: '500px' }}>
        <div className="card-header">
          <h3 className="card-title">Upload Receipt Image</h3>
        </div>
        <div className="card-body">
          <form onSubmit={handleUpload}>
            <div className="form-group">
              <label className="form-label">Receipt File *</label>
              <input
                type="file"
                className="form-control"
                onChange={handleFileChange}
                accept="image/*"
                required
              />
              {selectedFile && (
                <small style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', display: 'block' }}>
                  Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                </small>
              )}
            </div>
            
            <div className="form-group">
              <label className="form-label">Expense ID (Optional)</label>
              <input
                type="text"
                className="form-control"
                value={expenseId}
                onChange={(e) => setExpenseId(e.target.value)}
                placeholder="Link to existing expense"
              />
              <small style={{ color: 'var(--text-secondary)' }}>
                Leave empty to create an unlinked receipt
              </small>
            </div>
            
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={loading || !selectedFile}
              style={{ width: '100%' }}
            >
              {loading ? 'Uploading...' : 'Upload Receipt'}
            </button>
          </form>
        </div>
      </div>

      <div className="card" style={{ marginTop: '2rem' }}>
        <div className="card-header">
          <h3 className="card-title">Upload Instructions</h3>
        </div>
        <div className="card-body">
          <ul style={{ marginLeft: '1.5rem' }}>
            <li>Supported formats: JPG, PNG, GIF</li>
            <li>Maximum file size: 10MB</li>
            <li>For best OCR results, ensure the receipt is clearly visible and well-lit</li>
            <li>You can link the receipt to an existing expense by providing the Expense ID</li>
            <li>Receipts can also be uploaded without linking to process later</li>
          </ul>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}