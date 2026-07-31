import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { download_receipt } from '../api-client';
export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const res = await download_receipt(id);
        window.location.href = res.download_url;
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  if (loading) return <div className="loading">Downloading receipt...</div>;
  if (error) return (
    <div className="card">
      <div className="error-text" style={{ marginBottom: '1rem' }}>{error}</div>
      <button className="btn btn-secondary" onClick={() => navigate(-1)}>Go Back</button>
    </div>
  );
  return (
    <div className="card">
      <p>Receipt downloaded. <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>Go Back</button></p>
    </div>
  );
}