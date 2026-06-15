import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_event } from '../api-client';
import type { EventResponse } from '../types';
export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { setEvent(await get_event(id)); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!event) return <div className="error">Event not found</div>;
  return (
    <>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">Event</h1>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card"><h3>Details</h3>
          <div className="detail-row"><span>Type:</span><span className="tag">{event.event_type}</span></div>
          <div className="detail-row"><span>Source ID:</span><span>{event.source_id || '-'}</span></div>
          <div className="detail-row"><span>Created:</span><span>{new Date(event.created_at).toLocaleString()}</span></div>
        </div>
        <div className="card"><h3>Data</h3><pre>{JSON.stringify(event.data, null, 2)}</pre></div>
      </div>
    </>
  );
}