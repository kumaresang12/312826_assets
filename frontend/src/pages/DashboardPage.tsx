import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_todays_appointments } from '../api-client';
import type { DashboardStats, AppointmentResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, apptData] = await Promise.all([
          get_dashboard_stats(),
          get_todays_appointments(10)
        ]);
        setStats(statsData);
        setAppointments(apptData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const formatDateTime = (dt: string) => new Date(dt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      scheduled: 'pill-blue', confirmed: 'pill-teal', checked_in: 'pill-purple',
      in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-gray'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const today = new Date().toISOString().split('T')[0];
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats?.total_patients ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients?status=active')}>
          <div className="stat-label">Active Patients</div>
          <div className="stat-value">{stats?.active_patients ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/providers?status=active')}>
          <div className="stat-label">Active Providers</div>
          <div className="stat-value">{stats?.total_providers ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Today's Appointments</div>
          <div className="stat-value">{stats?.todays_appointments ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/appointments?status=scheduled')}>
          <div className="stat-label">Pending Appointments</div>
          <div className="stat-value">{stats?.pending_appointments ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/appointments?status=completed')}>
          <div className="stat-label">Completed Today</div>
          <div className="stat-value">{stats?.completed_appointments_today ?? 0}</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>Today's Appointments</h2>
        {appointments.length === 0 ? (
          <div className="empty-state">No appointments scheduled for today.</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Patient</th>
                  <th>Provider</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map(apt => (
                  <tr key={apt.id}>
                    <td>{formatDateTime(apt.scheduled_at)}</td>
                    <td>{apt.patient_name}</td>
                    <td>{apt.provider_name}</td>
                    <td>
                      <span className={apt.appointment_type === 'in_person' ? 'badge badge-solid' : 'badge badge-outline'}>
                        {apt.appointment_type === 'telehealth' && '📹 '}{apt.appointment_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td>{getStatusPill(apt.status)}</td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => navigate('/appointments')}>View</button>
                    </td>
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