import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { download_document } from '../api-client';

export default function DownloadPage() {
  const { document_id } = useParams<{ document_id: string }>();
  const navigate = useNavigate();
  const [downloading, setDownloading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleDownload = async () => {
    if (!document_id) {
      setToast('Document ID is required');
      return;
    }

    setDownloading(true);
    try {
      const blob = await download_document(document_id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `document-${document_id}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setToast('Document downloaded successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Download Document</h1>
        <p className="page-subtitle">Document ID: {document_id?.slice(0, 8)}</p>
      </div>

      <div className="card">
        <div className="card-content" style={{ textAlign: 'center' }}>
          <p style={{ marginBottom: '1.5rem' }}>
            Click the button below to download the document.
          </p>
          
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button 
              className="btn btn-primary" 
              onClick={handleDownload}
              disabled={downloading}
            >
              {downloading ? 'Downloading...' : 'Download Document'}
            </button>
            <button className="btn btn-outline" onClick={() => navigate('/documents')}>
              Back to Documents
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}