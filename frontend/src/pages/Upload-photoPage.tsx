import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { upload_profile_photo } from '../api-client';
export default function UploadPhotoPage() {
  const navigate = useNavigate();
  const studentId = localStorage.getItem('student_id');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Only JPEG and PNG files are allowed');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }
    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
    setError(null);
  };
  const handleUpload = async () => {
    if (!selectedFile || !studentId) return;
    setUploading(true);
    try {
      await upload_profile_photo(studentId, selectedFile);
      navigate('/profile');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Upload Profile Photo</h1>
      </div>
      <div className="card">
        <div className="card-body" style={{ textAlign: 'center' }}>
          {error && <div className="toast toast-error" style={{ position: 'static', marginBottom: '1rem' }}>{error}</div>}
          <div style={{ marginBottom: '1.5rem' }}>
            {preview ? (
              <img src={preview} alt="Preview" style={{ width: '150px', height: '150px', borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <div className="avatar-placeholder" style={{ width: '150px', height: '150px', margin: '0 auto', fontSize: '3rem' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="48" height="48">
                  <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
              </div>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png" onChange={handleFileSelect} style={{ display: 'none' }} />
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
              Select Photo
            </button>
            {selectedFile && (
              <button className="btn btn-primary" onClick={handleUpload} disabled={uploading}>
                {uploading ? <><span className="spinner"></span> Uploading...</> : 'Upload'}
              </button>
            )}
          </div>
          <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            Accepts JPEG or PNG, max 5MB
          </p>
        </div>
      </div>
    </>
  );
}