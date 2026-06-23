import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, ConsultationResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const today = new Date().toISOString().split('T')[0];
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { scheduled: 'pill-blue', in_progress: 'pill-yellow', completed: 'pill-green', cancelled: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getVisitTypePill = (type: string) => {
    const colors: Record<string, string> = { new_patient: 'pill-purple', follow_up: 'pill-blue', urgent: 'pill-red', routine: 'pill-gray' };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!stats) return <div className="empty-state">No data available</div>;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-value">{stats.total_patients}</div>
          <div className="stat-label">Total Patients</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/consultations?date_from=${today}&date_to=${today}`)}>
          <div className="stat-value">{stats.consultations_today}</div>
          <div className="stat-label">Today's Consultations</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/consultations?status=scheduled')}>
          <div className="stat-value">{stats.pending_consultations}</div>
          <div className="stat-label">Pending Consultations</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/prescriptions?status=active')}>
          <div className="stat-value">{stats.active_prescriptions}</div>
          <div className="stat-label">Active Prescriptions</div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Recent Consultations</h3>
        {stats.recent_consultations.length === 0 ? (
          <div className="empty-state">No recent consultations</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Consultation #</th>
                  <th>Patient</th>
                  <th>Visit Type</th>
                  <th>Chief Complaint</th>
                  <th>Status</th>
                  <th>Scheduled</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_consultations.map((c: ConsultationResponse) => (
                  <tr key={c.id} className="clickable-row" onClick={() => navigate(`/consultations/${c.id}`)}>
                    <td>{c.consultation_number}</td>
                    <td>{c.patient_name}</td>
                    <td>{getVisitTypePill(c.visit_type)}</td>
                    <td>{c.chief_complaint?.substring(0, 50)}{c.chief_complaint?.length > 50 ? '...' : ''}</td>
                    <td>{getStatusPill(c.status)}</td>
                    <td>{c.scheduled_at ? new Date(c.scheduled_at).toLocaleDateString() : '-'}</td>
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