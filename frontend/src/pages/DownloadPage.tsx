import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { download_document } from '../api-client'

export function DownloadPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      navigate('/documents');
      return;
    }

    const initiateDownload = async () => {
      try {
        const response = await download_document(id);
        window.location.href = response.download_url;
        navigate('/documents');
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    initiateDownload();
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="empty-state">
        <h3>Preparing Download...</h3>
        <p>Please wait while we generate your download link.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <h3>Download Failed</h3>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={() => navigate('/documents')}>
          Back to Documents
        </button>
      </div>
    );
  }

  return (
    <div className="empty-state">
      <h3>Download Complete</h3>
      <p>Your document should start downloading automatically.</p>
      <button className="btn btn-primary" onClick={() => navigate('/documents')}>
        Back to Documents
      </button>
    </div>
  );
}