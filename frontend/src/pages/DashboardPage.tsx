import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse, ExportBatchResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  if (!stats) return null;
  const statCards = [
    { label: 'Total Students', value: stats.total_students, onClick: () => navigate('/students') },
    { label: 'Pending Validation', value: stats.pending_validation, onClick: () => navigate('/students?status=pending_validation') },
    { label: 'Validated', value: stats.validated, onClick: () => navigate('/students?status=validated') },
    { label: 'Pending Export', value: stats.pending_export, onClick: () => navigate('/students?status=pending_export') },
    { label: 'Exported', value: stats.exported, onClick: () => navigate('/students?status=exported') },
    { label: 'Confirmed', value: stats.confirmed, onClick: () => navigate('/students?status=confirmed') },
    { label: 'Failed', value: stats.failed, onClick: () => navigate('/students?status=failed') },
    { label: 'Unresolved Errors', value: stats.unresolved_errors, onClick: () => navigate('/validation-errors?resolved=false') }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        {statCards.map(card => (
          <div key={card.label} className="stat-card" onClick={card.onClick}>
            <div className="stat-label">{card.label}</div>
            <div className="stat-value">{card.value}</div>
          </div>
        ))}
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Intake by Channel</h3>
        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
          <div><strong>Web:</strong> {stats.intake_by_channel.web}</div>
          <div><strong>Admin:</strong> {stats.intake_by_channel.admin}</div>
          <div><strong>Bulk:</strong> {stats.intake_by_channel.bulk}</div>
          <div><strong>API:</strong> {stats.intake_by_channel.api}</div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Recent Export Batches</h3>
        {stats.recent_batches.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No recent batches</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Batch Number</th>
                  <th>Status</th>
                  <th>Records</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_batches.map((batch: ExportBatchResponse) => (
                  <tr key={batch.id} className="clickable-row" onClick={() => navigate(`/export-batches/${batch.id}`)}>
                    <td>{batch.batch_number}</td>
                    <td><span className={`pill pill-${batch.status}`}>{batch.status}</span></td>
                    <td>{batch.record_count}</td>
                    <td>{new Date(batch.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}