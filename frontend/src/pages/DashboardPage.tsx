import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_components } from '../api-client'
import type { Component } from '../types'

export default function DashboardPage() {
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const response = await get_components({ page_size: 1000 });
        setComponents(response.data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const waveStats = Array.from({ length: 7 }, (_, i) => {
    const wave = i + 1;
    const waveComponents = components.filter(c => c.wave === wave);
    return {
      wave,
      total: waveComponents.length,
      completed: waveComponents.filter(c => c.status === 'completed').length,
    };
  });

  const statusStats = [
    { status: 'pending', label: 'Pending', count: components.filter(c => c.status === 'pending').length },
    { status: 'in_progress', label: 'In Progress', count: components.filter(c => c.status === 'in_progress').length },
    { status: 'completed', label: 'Completed', count: components.filter(c => c.status === 'completed').length },
    { status: 'blocked', label: 'Blocked', count: components.filter(c => c.status === 'blocked').length },
  ];

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <p className="page-subtitle">Overview of PHP to Jakarta EE migration progress</p>
      </div>

      <div className="stats-grid">
        {waveStats.map(({ wave, total, completed }) => (
          <div key={wave} className="stat-card" onClick={() => navigate(`/components?wave=${wave}`)}>
            <div className="stat-value">{completed}/{total}</div>
            <div className="stat-label">Wave {wave} Components</div>
            {total > 0 && (
              <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
                <div className="progress-fill" style={{ width: `${(completed / total) * 100}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="stats-grid">
        {statusStats.map(({ status, label, count }) => (
          <div key={status} className="stat-card" onClick={() => navigate(`/components?status=${status}`)}>
            <div className="stat-value">{count}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Quick Stats</h3>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Total Components</div>
              <div className="detail-value">{components.length}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total Estimated Hours</div>
              <div className="detail-value">{components.reduce((sum, c) => sum + c.estimated_hours, 0).toFixed(1)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total Actual Hours</div>
              <div className="detail-value">{components.reduce((sum, c) => sum + (c.actual_hours || 0), 0).toFixed(1)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Completion Rate</div>
              <div className="detail-value">{components.length > 0 ? ((statusStats[2].count / components.length) * 100).toFixed(1) : 0}%</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}