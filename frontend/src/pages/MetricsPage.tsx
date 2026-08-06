import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_analytics_metrics } from '../api-client';
import { AnalyticsResponse } from '../types';

export default function MetricsPage() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    slaMetrics: true,
    agentPerformance: false
  });

  const loadMetrics = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_analytics_metrics();
      setMetrics(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleRefresh = () => {
    loadMetrics();
    setToast('Metrics refreshed');
  };

  const toggleSection = (sectionKey: string) => {
    setOpenSections(prev => ({
      ...prev,
      [sectionKey]: !prev[sectionKey]
    }));
  };

  if (loading) {
    return <div className="loading">Loading metrics...</div>;
  }

  if (error) {
    return <div className="error">Error loading metrics: {error}</div>;
  }

  if (!metrics) {
    return <div className="empty-state">No metrics data available</div>;
  }

  const { summary, sla_metrics, agent_performance } = metrics;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button onClick={handleRefresh} className="btn btn-primary">
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tickets')}>
          <div className="stat-label">Total Tickets</div>
          <div className="stat-value">{summary.total_tickets.toLocaleString()}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tickets?status=open')}>
          <div className="stat-label">Open Tickets</div>
          <div className="stat-value">{summary.open_tickets.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Resolved Tickets</div>
          <div className="stat-value">{summary.resolved_tickets.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Resolution Time</div>
          <div className="stat-value">{summary.avg_resolution_time_hours.toFixed(1)}h</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">SLA Compliance</div>
          <div className="stat-value">{(summary.sla_compliance_rate * 100).toFixed(1)}%</div>
        </div>
      </div>

      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('slaMetrics')}>
          <span className={`collapsible-chevron ${openSections.slaMetrics ? 'open' : ''}`}>▶</span>
          <h2 className="collapsible-title">SLA Metrics by Tier</h2>
        </div>
        {openSections.slaMetrics && (
          <div className="card">
            <div className="stats-grid">
              {Object.entries(sla_metrics).map(([tier, data]) => (
                <div key={tier} className="stat-card">
                  <div className="stat-label">{tier.charAt(0).toUpperCase() + tier.slice(1)}</div>
                  <div className="stat-value">{(data.compliance_rate * 100).toFixed(1)}%</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginTop: '0.5rem' }}>
                    {data.sla_met}/{data.total_tickets} met SLA
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('agentPerformance')}>
          <span className={`collapsible-chevron ${openSections.agentPerformance ? 'open' : ''}`}>▶</span>
          <h2 className="collapsible-title">Agent Performance</h2>
        </div>
        {openSections.agentPerformance && (
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Tickets Handled</th>
                  <th>Avg Resolution Time</th>
                  <th>SLA Compliance</th>
                </tr>
              </thead>
              <tbody>
                {agent_performance.map(agent => (
                  <tr key={agent.agent_id}>
                    <td>{agent.agent_name}</td>
                    <td>{agent.tickets_handled}</td>
                    <td>{agent.avg_resolution_hours.toFixed(1)}h</td>
                    <td>
                      <span className={`badge ${agent.sla_compliance_rate >= 0.9 ? 'badge-resolved' : agent.sla_compliance_rate >= 0.7 ? 'badge-waiting' : 'badge-p1'}`}>
                        {(agent.sla_compliance_rate * 100).toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}