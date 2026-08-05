import React, { useState } from 'react';
import { upload_receipt, delete_receipt } from '../api-client';
import type { ReceiptResponse } from '../types';

interface ReceiptsPageProps {
  receipts: ReceiptResponse[];
  expenseId: string;
  onReceiptsUpdated: (receipts: ReceiptResponse[]) => void;
}

export default function ReceiptsPage({ receipts, expenseId, onReceiptsUpdated }: ReceiptsPageProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(null);
    try {
      const uploadPromises = Array.from(files).map(file => 
        upload_receipt(file, expenseId)
      );
      const newReceipts = await Promise.all(uploadPromises);
      onReceiptsUpdated([...receipts, ...newReceipts]);
      e.target.value = ''; // Reset file input
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (receipt: ReceiptResponse) => {
    if (window.confirm(`Delete receipt "${receipt.filename}"?`)) {
      setDeleting(receipt.id);
      try {
        await delete_receipt(receipt.id);
        onReceiptsUpdated(receipts.filter(r => r.id !== receipt.id));
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setDeleting(null);
      }
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="card">
      <h3>Receipts</h3>
      
      {error && <div className="error">{error}</div>}
      
      <div className="form-group">
        <label className="form-label">Upload Receipts</label>
        <input 
          type="file"
          accept="image/*,.pdf"
          multiple
          onChange={handleFileUpload}
          disabled={uploading}
          className="form-input"
        />
        {uploading && <p>Uploading receipts...</p>}
      </div>

      {receipts.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px', marginTop: '20px' }}>
          {receipts.map(receipt => (
            <div key={receipt.id} style={{ border: '1px solid var(--gray-200)', borderRadius: 'var(--border-radius)', padding: '16px' }}>
              <div style={{ aspectRatio: '3/2', marginBottom: '8px', overflow: 'hidden', borderRadius: 'var(--border-radius)' }}>
                {receipt.mime_type.startsWith('image/') ? (
                  <img 
                    src={receipt.thumbnail_url} 
                    alt={receipt.filename}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{ 
                    width: '100%', 
                    height: '100%', 
                    backgroundColor: 'var(--gray-100)', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    fontSize: '32px'
                  }}>
                    📄
                  </div>
                )}
              </div>
              
              <p style={{ fontSize: '14px', fontWeight: '500', margin: '0 0 4px 0' }}>
                {receipt.filename}
              </p>
              <p style={{ fontSize: '12px', color: 'var(--gray-500)', margin: '0 0 8px 0' }}>
                {formatFileSize(receipt.file_size)}
              </p>
              
              <div style={{ display: 'flex', gap: '8px' }}>
                <a 
                  href={receipt.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                  style={{ fontSize: '12px', padding: '4px 8px', flex: 1, textAlign: 'center' }}
                >
                  View
                </a>
                <button 
                  onClick={() => handleDelete(receipt)}
                  disabled={deleting === receipt.id}
                  className="btn btn-error"
                  style={{ fontSize: '12px', padding: '4px 8px', flex: 1 }}
                >
                  {deleting === receipt.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>No receipts uploaded yet</p>
        </div>
      )}
    </div>
  );
}