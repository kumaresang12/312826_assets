import React, { useState, useEffect } from 'react';
import { ReceiptResponse } from '../types';
import { upload_receipt, delete_receipt } from '../api-client';

function ReceiptsPage() {
  const [receipts, setReceipts] = useState<ReceiptResponse[]>([]);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    setUploading(true);
    try {
      const uploadPromises = Array.from(files).map(file => upload_receipt(file));
      const uploadedReceipts = await Promise.all(uploadPromises);
      
      setReceipts(prev => [...uploadedReceipts, ...prev]);
      setToast(`${uploadedReceipts.length} receipt(s) uploaded successfully`);
      
      e.target.value = '';
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this receipt?')) return;
    
    try {
      await delete_receipt(id);
      setReceipts(prev => prev.filter(receipt => receipt.id !== id));
      setToast('Receipt deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const isImage = (contentType: string) => {
    return contentType.startsWith('image/');
  };

  const openImageModal = (url: string) => {
    setSelectedImage(url);
    setShowImageModal(true);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Receipt Manager</h1>
        <p className="page-subtitle">Upload and manage receipt files</p>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h2 className="card-title">Upload Receipts</h2>
        </div>
        <div className="card-body">
          <div className="file-upload">
            <input
              type="file"
              id="receipt-upload"
              multiple
              accept="image/*,.pdf"
              onChange={handleFileUpload}
              disabled={uploading}
              style={{ display: 'none' }}
            />
            <label htmlFor="receipt-upload" style={{ cursor: uploading ? 'not-allowed' : 'pointer' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📁</div>
                <div style={{ fontSize: '1.125rem', fontWeight: '500', marginBottom: '0.5rem' }}>
                  {uploading ? 'Uploading...' : 'Click to upload receipts'}
                </div>
                <div style={{ color: 'var(--gray-500)' }}>
                  Support for images and PDF files. Multiple files allowed.
                </div>
              </div>
            </label>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">My Receipts ({receipts.length})</h2>
        </div>
        <div className="card-body">
          {receipts.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📄</div>
              <div style={{ fontSize: '1.125rem', marginBottom: '0.5rem' }}>No receipts uploaded yet</div>
              <div style={{ color: 'var(--gray-500)' }}>Upload your first receipt using the form above</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
              {receipts.map(receipt => (
                <div key={receipt.id} className="card">
                  <div className="card-body">
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                      {isImage(receipt.content_type) ? (
                        <img
                          src={receipt.thumbnail_url || receipt.url}
                          alt={receipt.filename}
                          className="receipt-thumbnail"
                          style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: 'var(--border-radius)', cursor: 'pointer' }}
                          onClick={() => openImageModal(receipt.url)}
                        />
                      ) : (
                        <div style={{
                          width: '80px',
                          height: '80px',
                          backgroundColor: 'var(--gray-100)',
                          borderRadius: 'var(--border-radius)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '2rem'
                        }}>
                          📄
                        </div>
                      )}
                      
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '500', marginBottom: '0.25rem' }}>
                          {receipt.filename}
                        </div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginBottom: '0.25rem' }}>
                          {formatFileSize(receipt.file_size)} • {receipt.content_type}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>
                          Uploaded {formatDate(receipt.created_at)}
                        </div>
                      </div>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <a
                          href={receipt.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm btn-primary"
                        >
                          View
                        </a>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(receipt.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showImageModal && selectedImage && (
        <div className="modal-overlay" onClick={() => setShowImageModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '90vw', maxHeight: '90vh' }}>
            <div className="modal-header">
              <h3 className="modal-title">Receipt Image</h3>
              <button
                className="modal-close"
                onClick={() => setShowImageModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <img
                src={selectedImage}
                alt="Receipt"
                style={{ width: '100%', height: 'auto', maxHeight: '70vh', objectFit: 'contain' }}
              />
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default ReceiptsPage;