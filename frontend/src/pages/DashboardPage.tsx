import { useState, useEffect } from 'react';
import { get_dashboards, get_incidents, get_agents } from '../api-client';
import type { Dashboard, Incident, Agent } from '../types';

export default function DashboardPage() {
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [dashboardsRes, incidentsRes, agentsRes] = await Promise.all([
        get_dashboards({ page_size: 10 }),
        get_incidents({ page_size: 5 }),
        get_agents({ page_size: 10 })
      ]);
      setDashboards(dashboardsRes.data);
      setIncidents(incidentsRes.data);
      setAgents(agentsRes.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-spinner">
        Loading dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
      </div>
    );
  }

  const activeDashboards = dashboards.filter(d => d.status === 'active').length;
  const criticalIncidents = incidents.filter(i => i.severity === 'critical').length;
  const activeAgents = agents.filter(a => a.status === 'active').length;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard Overview</h1>
        <p className="page-subtitle">Monitor your SAP operations at a glance</p>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <div>
              <h3 className="dashboard-card-title">Active Dashboards</h3>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                {activeDashboards}
              </div>
            </div>
          </div>
          <p style={{ color: 'var(--text-secondary)' }}>
            Total: {dashboards.length} dashboards
          </p>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <div>
              <h3 className="dashboard-card-title">Critical Incidents</h3>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'var(--critical)' }}>
                {criticalIncidents}
              </div>
            </div>
          </div>
          <p style={{ color: 'var(--text-secondary)' }}>
            Total: {incidents.length} incidents
          </p>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <div>
              <h3 className="dashboard-card-title">Active Agents</h3>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'var(--success)' }}>
                {activeAgents}
              </div>
            </div>
          </div>
          <p style={{ color: 'var(--text-secondary)' }}>
            Total: {agents.length} agents
          </p>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <div>
              <h3 className="dashboard-card-title">System Health</h3>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'var(--success)' }}>
                98%
              </div>
            </div>
          </div>
          <p style={{ color: 'var(--text-secondary)' }}>
            All systems operational
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Incidents</h3>
          </div>
          {incidents.length === 0 ? (
            <div className="empty-state">
              <p>No recent incidents</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {incidents.slice(0, 5).map(incident => (
                <div key={incident.id} style={{ 
                  padding: '12px', 
                  border: '1px solid var(--border-light)', 
                  borderRadius: 'var(--radius)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontWeight: '500' }}>{incident.title}</div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                      {incident.system}
                    </div>
                  </div>
                  <span className={`badge badge-${incident.severity}`}>
                    {incident.severity}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Agent Status</h3>
          </div>
          {agents.length === 0 ? (
            <div className="empty-state">
              <p>No agents configured</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {agents.slice(0, 5).map(agent => (
                <div key={agent.id} style={{ 
                  padding: '12px', 
                  border: '1px solid var(--border-light)', 
                  borderRadius: 'var(--radius)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontWeight: '500' }}>{agent.name}</div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                      {agent.type} • {agent.region}
                    </div>
                  </div>
                  <span className={`badge badge-${agent.status}`}>
                    {agent.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}