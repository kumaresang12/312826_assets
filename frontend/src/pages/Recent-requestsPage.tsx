import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_recent_requests } from '../api-client';
import type { RequestSummary } from '../types';

export default function RecentRequestsPage() {
  const [requests, setRequests] = useState<RequestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_recent_requests({ limit: 10 });
        setRequests(res.items);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div>Loading...</div>;
  return (
    <div>
      <h1 className="page-title">Recent Requests</h1>
      <div className="card">
        {requests.map(r => (
          <div key={r.id} onClick={() => navigate(`/requests/${r.id}`)} style={{ padding: 12, borderBottom: '1px solid var(--gray-200)', cursor: 'pointer' }}>
            <strong>{r.ticket_id}</strong> - {r.title}
          </div>
        ))}
      </div>
    </div>
  );
}