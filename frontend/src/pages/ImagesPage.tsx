import React, { useState } from 'react';
import { ImageUploadResponse } from '../types';
import { upload_image } from '../api-client';

export default function ImagesPage() {
  const [uploading, setUploading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<ImageUploadResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [requestId, setRequestId] = useState('');

  React.useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(null);
    
    try {
      const uploadPromises = Array.from(files).map(file => 
        upload_image(file, requestId || undefined)
      );
      
      const results = await Promise.all(uploadPromises);
      setUploadedImages(prev => [...prev, ...results]);
      setToast(`Successfully uploaded ${results.length} image(s)`);
    } catch (err) {
      setError((err as Error).message);
      setToast('Failed to upload images');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Images</h1>
        <p className="page-subtitle">Upload and manage request images</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Upload Images</h2>
        </div>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Request ID (optional)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Associate with specific request"
              value={requestId}
              onChange={(e) => setRequestId(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Select Images</label>
            <input
              type="file"
              className="form-input"
              multiple
              accept="image/*"
              onChange={handleFileUpload}
              disabled={uploading}
            />
          </div>
        </div>
        
        {uploading && (
          <div className="empty-state">
            <div className="loading-spinner"></div>
            <p>Uploading images...</p>
          </div>
        )}

        {error && (
          <div className="error-message">
            Error uploading images: {error}
          </div>
        )}
      </div>

      {uploadedImages.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Uploaded Images ({uploadedImages.length})</h2>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Preview</th>
                  <th>Filename</th>
                  <th>Size</th>
                  <th>Uploaded</th>
                  <th>URL</th>
                </tr>
              </thead>
              <tbody>
                {uploadedImages.map((image) => (
                  <tr key={image.id}>
                    <td>
                      <img 
                        src={image.url} 
                        alt={image.filename}
                        style={{ 
                          width: '60px', 
                          height: '60px', 
                          objectFit: 'cover', 
                          borderRadius: 'var(--radius)' 
                        }}
                      />
                    </td>
                    <td>{image.filename}</td>
                    <td>{formatFileSize(image.size)}</td>
                    <td>{new Date(image.created_at).toLocaleDateString()}</td>
                    <td>
                      <a 
                        href={image.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="btn btn-secondary"
                        style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                      >
                        View
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {uploadedImages.length === 0 && !uploading && (
        <div className="card">
          <div className="empty-state">
            <h3>No Images Uploaded</h3>
            <p>Upload images to see them listed here.</p>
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