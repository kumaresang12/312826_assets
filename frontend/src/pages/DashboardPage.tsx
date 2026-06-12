import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_clients } from '../api-client';
import type { DashboardStatsResponse, ClientResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [statsData, clientsData] = await Promise.all([get_dashboard_stats(), get_clients()]);
        setStats(statsData);
        setClients(clientsData.items);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);
  const getClientIdByName = (name: string): string | undefined => {
    const client = clients.find((c) => c.name === name);
    return client?.id;
  };
  const getBarColor = (type: string): string => {
    if (type === 'Review') return 'blue';
    if (type === 'Approve') return 'purple';
    return 'orange';
  };
  const maxTypeCount = stats ? Math.max(...stats.tasks_by_type.map((t) => t.count), 1) : 1;
  if (loading) {
    return (
      <div>
        <div className="stats-grid">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="stat-card">
              <div className="loading-skeleton" style={{ width: '48px', height: '48px', borderRadius: '8px', marginBottom: '16px' }} />
              <div className="loading-skeleton" style={{ width: '60px', height: '32px', marginBottom: '8px' }} />
              <div className="loading-skeleton" style={{ width: '100px', height: '16px' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">⚠️</div>
        <div className="empty-state-title">Unable to load dashboard</div>
        <div className="empty-state-text">{error}</div>
        <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }
  if (!stats) return null;
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/worklist')}>
          <div className="stat-icon blue">📋</div>
          <div className="stat-value">{stats.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/worklist?status=Mark%20as%20completed')}>
          <div className="stat-icon warning">⏳</div>
          <div className="stat-value">{stats.pending_tasks}</div>
          <div className="stat-label">Pending Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/worklist?status=Completed')}>
          <div className="stat-icon success">✓</div>
          <div className="stat-value">{stats.completed_tasks}</div>
          <div className="stat-label">Completed Tasks</div>
        </div>
      </div>
      <div className="chart-container">
        <div className="chart-card">
          <div className="chart-title">Tasks by Type</div>
          <div className="bar-chart">
            {stats.tasks_by_type.map((item) => (
              <div key={item.task_type} className="bar-item" onClick={() => navigate(`/worklist?task_type=${encodeURIComponent(item.task_type)}`)}>
                <div className="bar-label">
                  <span>{item.task_type}</span>
                  <span>{item.count}</span>
                </div>
                <div className="bar-track">
                  <div className={`bar-fill ${getBarColor(item.task_type)}`} style={{ width: `${(item.count / maxTypeCount) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="chart-card">
          <div className="chart-title">Tasks by Client</div>
          <div className="client-list">
            {stats.tasks_by_client.slice(0, 8).map((item) => {
              const clientId = getClientIdByName(item.client_name);
              return (
                <div key={item.client_name} className="client-list-item" onClick={() => clientId && navigate(`/worklist?client_id=${clientId}`)}>
                  <span className="client-name">{item.client_name}</span>
                  <span className="client-count">{item.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}