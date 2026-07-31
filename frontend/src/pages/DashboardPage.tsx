import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_clients, list_audit_logs } from '../api-client';
import type { ClientResponse, AuditLogResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalClients, setTotalClients] = useState(0);
  const [activeClients, setActiveClients] = useState(0);
  const [totalLogs, setTotalLogs] = useState(0);
  const [recentClients, setRecentClients] = useState<ClientResponse[]>([]);
  const [recentLogs, setRecentLogs] = useState<AuditLogResponse[]>([]);
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [clientsRes, logsRes] = await Promise.all([
          list_clients({ page_size: 5, sort_by: 'created_at', order: 'desc' }),
          list_audit_logs({ page_size: 5, sort_by: 'timestamp', order: 'desc' }),
        ]);
        setTotalClients(clientsRes.total);
        setActiveClients(clientsRes.items.filter((c) => c.status === 'active').length);
        setRecentClients(clientsRes.items);
        setTotalLogs(logsRes.total);
        setRecentLogs(logsRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={() => navigate('/converter')}>
          🔄 Quick Convert
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/clients')}>
          <div className="stat-icon blue">👥</div>
          <div className="stat-label">Total Clients</div>
          <div className="stat-value">{totalClients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/clients?status=active')}>
          <div className="stat-icon green">✓</div>
          <div className="stat-label">Active Clients</div>
          <div className="stat-value">{activeClients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/audit-logs?from_date=${todayStart.toISOString()}`)}>
          <div className="stat-icon purple">📊</div>
          <div className="stat-label">API Calls (Total)</div>
          <div className="stat-value">{totalLogs}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/timezones')}>
          <div className="stat-icon gold">🌍</div>
          <div className="stat-label">Time Zones</div>
          <div className="stat-value">400+</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Clients</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/clients')}>
              View All
            </button>
          </div>
          {recentClients.length === 0 ? (
            <div className="empty-state">
              <p>No clients yet</p>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Tier</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentClients.map((c) => (
                    <tr key={c.id} className="clickable" onClick={() => navigate(`/clients/${c.id}`)}>
                      <td>{c.name}</td>
                      <td>
                        <span className={`pill ${c.tier === 'free' ? 'pill-gray' : c.tier === 'standard' ? 'pill-blue' : 'pill-gold'}`}>
                          {c.tier}
                        </span>
                      </td>
                      <td>
                        <span className={`pill ${c.status === 'active' ? 'pill-green' : c.status === 'suspended' ? 'pill-orange' : 'pill-red'}`}>
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Activity</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/audit-logs')}>
              View All
            </button>
          </div>
          {recentLogs.length === 0 ? (
            <div className="empty-state">
              <p>No audit logs yet</p>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Status</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogs.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <span className={`pill ${
                          l.action.includes('token') ? (l.action === 'token_revoked' ? 'pill-red' : l.action === 'token_refreshed' ? 'pill-cyan' : 'pill-blue') :
                          l.action.includes('conversion') ? 'pill-green' :
                          l.action.includes('client') ? (l.action === 'client_deleted' ? 'pill-red' : 'pill-purple') : 'pill-gray'
                        }`}>
                          {l.action.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td>
                        <span className={`pill ${l.status === 'success' ? 'pill-green' : 'pill-red'}`}>
                          {l.status}
                        </span>
                      </td>
                      <td>{new Date(l.timestamp).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}