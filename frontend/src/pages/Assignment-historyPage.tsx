import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_lead_assignment_history, get_lead } from '../api-client';
import type { AssignmentHistoryResponse, LeadResponse } from '../types';
export default function AssignmentHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [lead, setLead] = useState<LeadResponse | null>(null);
  const [history, setHistory] = useState<AssignmentHistoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [leadData, historyData] = await Promise.all([get_lead(id), get_lead_assignment_history(id)]);
        setLead(leadData);
        setHistory(historyData);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  if (loading) return <div className="card">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
      <div className="page-header">
        <h1 className="page-title">Assignment History: {lead?.company_name}</h1>
      </div>
      {history.length === 0 ? (
        <div className="card"><p style={{ color: 'var(--text-muted)' }}>No assignment history for this lead.</p></div>
      ) : (
        history.map((h) => (
          <div key={h.id} className="history-item">
            <div className="history-header">
              <span className="history-title">{h.previous_owner_name || 'Unassigned'} → {h.new_owner_name}</span>
              <span className="history-date">{new Date(h.created_at).toLocaleString()}</span>
            </div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              <div>Reason: {h.assignment_reason.replace(/_/g, ' ')}</div>
              <div>Assigned by: {h.assigned_by_name}</div>
              {h.assignment_notes && <div style={{ marginTop: '0.5rem' }}>{h.assignment_notes}</div>}
            </div>
          </div>
        ))
      )}
    </div>
  );
}