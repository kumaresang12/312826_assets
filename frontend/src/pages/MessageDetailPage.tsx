import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_message } from '../api-client';
import type { MessageDetailResponse } from '../types';
export default function MessageDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [message, setMessage] = useState<MessageDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { setMessage(await get_message(id)); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!message) return <div className="error">Message not found</div>;
  return (
    <>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">Message</h1>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card"><h3>Details</h3>
          <div className="detail-row"><span>Type:</span><span className="tag">{message.message_type}</span></div>
          <div className="detail-row"><span>Sender:</span><span>{message.sender_id}</span></div>
          <div className="detail-row"><span>Recipient:</span><span>{message.recipient_id}</span></div>
          <div className="detail-row"><span>Status:</span><span className={`pill pill-${message.status}`}>{message.status}</span></div>
          <div className="detail-row"><span>Sent:</span><span>{new Date(message.created_at).toLocaleString()}</span></div>
        </div>
        <div className="card"><h3>Payload</h3><pre>{JSON.stringify(message.payload, null, 2)}</pre></div>
      </div>
    </>
  );
}