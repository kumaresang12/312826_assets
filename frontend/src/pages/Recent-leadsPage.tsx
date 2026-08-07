import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_recent_leads } from '../api-client';
import type { LeadResponse } from '../types';
export default function RecentLeadsPage() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState<LeadResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_recent_leads(20);
        setLeads(res);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Recent Leads</h1></div>
      <div className="card">
        <div className="card-body">
          {leads.length === 0 ? <p>No recent leads</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {leads.map(lead => (
                <div key={lead.id} onClick={() => navigate(`/leads/${lead.id}`)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', borderRadius: 'var(--radius)', cursor: 'pointer', border: '1px solid var(--border-color)' }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{lead.first_name} {lead.last_name}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{lead.email}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className={`pill segment-${lead.segment}`}>{lead.segment}</span>
                    <span className={`pill pill-${lead.status}`}>{lead.status}</span>
                    <span style={{ fontWeight: 600 }}>{lead.score}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}