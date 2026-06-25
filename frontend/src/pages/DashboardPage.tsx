import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, AppointmentResponse } from '../types';
function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatTime(date: string) {
  return new Date(date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}
function getStatusPill(status: string) {
  const map: Record<string, string> = {
    scheduled: 'pill-blue', confirmed: 'pill-cyan', checked_in: 'pill-purple',
    in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-gray', no_show: 'pill-red'
  };
  return map[status] || 'pill-gray';
}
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
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  const today = new Date().toISOString().split('T')[0];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-value">{stats.total_patients}</div>
          <div className="stat-label">Total Patients</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/doctors')}>
          <div className="stat-value">{stats.total_doctors}</div>
          <div className="stat-label">Total Doctors</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-value">{stats.appointments_today}</div>
          <div className="stat-label">Appointments Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/appointments')}>
          <div className="stat-value">{stats.appointments_this_week}</div>
          <div className="stat-label">This Week</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/billing?status=pending')}>
          <div className="stat-value">{stats.pending_invoices}</div>
          <div className="stat-label">Pending Invoices</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatCurrency(stats.revenue_this_month)}</div>
          <div className="stat-label">Revenue This Month</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{(stats.no_show_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">No-Show Rate</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '16px' }}>Recent Appointments</h2>
        {stats.recent_appointments.length === 0 ? (
          <div className="empty">No recent appointments</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Date/Time</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_appointments.map((apt: AppointmentResponse) => (
                  <tr key={apt.id} className="table-row" onClick={() => navigate(`/appointments/${apt.id}`)}>
                    <td>{formatDate(apt.appointment_datetime)} {formatTime(apt.appointment_datetime)}</td>
                    <td>{apt.patient_name}</td>
                    <td>{apt.doctor_name}</td>
                    <td><span className={`pill ${apt.appointment_type === 'in_person' ? 'pill-blue' : apt.appointment_type === 'telehealth' ? 'pill-purple' : 'pill-teal'}`}>{apt.appointment_type.replace('_', ' ')}</span></td>
                    <td><span className={`pill ${getStatusPill(apt.status)}`}>{apt.status.replace('_', ' ')}</span></td>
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