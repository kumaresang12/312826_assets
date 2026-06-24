import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_today_appointments } from '../api-client';
import type { DashboardStats, Appointment } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [todayAppts, setTodayAppts] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, todayData] = await Promise.all([get_dashboard_stats(), get_today_appointments()]);
        setStats(statsData);
        setTodayAppts(todayData.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'scheduled': return 'pill-blue';
      case 'confirmed': return 'pill-green';
      case 'completed': return 'pill-gray';
      case 'cancelled': return 'pill-red';
      case 'no_show': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-icon stat-icon-blue">👨‍⚕️</div>
          <div className="stat-card-title">Total Doctors</div>
          <div className="stat-card-value">{stats?.total_doctors ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon stat-icon-green">✓</div>
          <div className="stat-card-title">Active Doctors</div>
          <div className="stat-card-value">{stats?.active_doctors ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon stat-icon-purple">🏥</div>
          <div className="stat-card-title">Total Patients</div>
          <div className="stat-card-value">{stats?.total_patients ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon stat-icon-yellow">📅</div>
          <div className="stat-card-title">Appointments Today</div>
          <div className="stat-card-value">{stats?.appointments_today ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon stat-icon-blue">📆</div>
          <div className="stat-card-title">This Week</div>
          <div className="stat-card-value">{stats?.appointments_this_week ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon stat-icon-yellow">⏳</div>
          <div className="stat-card-title">Pending</div>
          <div className="stat-card-value">{stats?.pending_appointments ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon stat-icon-green">✅</div>
          <div className="stat-card-title">Completed</div>
          <div className="stat-card-value">{stats?.completed_appointments ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon stat-icon-purple">📋</div>
          <div className="stat-card-title">Total Appointments</div>
          <div className="stat-card-value">{stats?.total_appointments ?? 0}</div>
        </div>
      </div>
      <div className="today-appointments">
        <h3>Today's Appointments</h3>
        <div className="card">
          {todayAppts.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📅</div>
              <div className="empty-state-text">No appointments scheduled for today</div>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Appointment #</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Time</th>
                    <th>Reason</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {todayAppts.map((appt) => (
                    <tr key={appt.id} style={{ cursor: 'pointer' }} onClick={() => navigate('/appointments')}>
                      <td>{appt.appointment_number}</td>
                      <td>{appt.patient_name}</td>
                      <td>{appt.doctor_name}</td>
                      <td>{appt.appointment_time}</td>
                      <td>{appt.reason}</td>
                      <td><span className={`pill ${getStatusClass(appt.status)}`}>{appt.status}</span></td>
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