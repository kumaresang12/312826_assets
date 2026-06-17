import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_bed_stats } from '../api-client';
import type { BedStats } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<BedStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_bed_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>;
  }
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Beds</div>
          <div className="stat-value">{stats.total_beds}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/beds?status=occupied')}>
          <div className="stat-label">Occupied</div>
          <div className="stat-value danger">{stats.occupied}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/beds?status=vacant')}>
          <div className="stat-label">Vacant</div>
          <div className="stat-value success">{stats.vacant}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Maintenance</div>
          <div className="stat-value warning">{stats.maintenance}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Reserved</div>
          <div className="stat-value">{stats.reserved}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Occupancy Rate</div>
          <div className="stat-value">{(stats.occupancy_rate * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Isolation Beds</div>
          <div className="stat-value">{stats.isolation_beds_occupied} / {stats.isolation_beds_total}</div>
        </div>
      </div>
    </div>
  );
}