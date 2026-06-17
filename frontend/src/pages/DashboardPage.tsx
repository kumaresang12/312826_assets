import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_todays_appointments, update_appointment_status } from '../api-client';
import type { DashboardStats, AppointmentResponse, AppointmentStatus } from '../types';
function formatDateTime(dt: string): string {
  return new Date(dt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [checkingIn, setCheckingIn] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, a] = await Promise.all([get_dashboard_stats(), get_todays_appointments(10)]);
        setStats(s);
        setAppointments(a.items);
      } catch (e) {
        setToast({ msg: (e as Error).message, type: 'error' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const handleCheckIn = async (id: string) => {
    setCheckingIn(id);
    try {
      const updated = await update_appointment_status(id, 'checked_in');
      setAppointments(prev => prev.map(a => a.id === id ? updated : a));
      setToast({ msg: 'Patient checked in', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setCheckingIn(null);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  const today = new Date().toISOString().split('T')[0];
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats?.total_patients ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients?status=active')}>
          <div className="stat-label">Active Patients</div>
          <div className="stat-value">{stats?.active_patients ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/providers')}>
          <div className="stat-label">Total Providers</div>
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
        <div className="stat-card">
          <div className="stat-label">Completed Today</div>
          <div className="stat-value">{stats?.completed_today ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">No-Shows Today</div>
          <div className="stat-value">{stats?.no_shows_today ?? 0}</div>
        </div>
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>Today's Appointments</h3>
          <span className="link" onClick={() => navigate('/appointments')}>View All Appointments →</span>
        </div>
        {appointments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📅</div>
            <div className="empty-state-text">No appointments scheduled for today</div>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '12px 8px', borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }}>Time</th>
                <th style={{ textAlign: 'left', padding: '12px 8px', borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }}>Patient</th>
                <th style={{ textAlign: 'left', padding: '12px 8px', borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }}>Provider</th>
                <th style={{ textAlign: 'left', padding: '12px 8px', borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }}>Type</th>
                <th style={{ textAlign: 'left', padding: '12px 8px', borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }}>Status</th>
                <th style={{ textAlign: 'left', padding: '12px 8px', borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map(apt => (
                <tr key={apt.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/appointments/${apt.id}`)}>
                  <td style={{ padding: '12px 8px', borderBottom: '1px solid #f3f4f6', fontSize: 14 }}>{formatDateTime(apt.appointment_datetime)}</td>
                  <td style={{ padding: '12px 8px', borderBottom: '1px solid #f3f4f6', fontSize: 14 }}>{apt.patient_name}</td>
                  <td style={{ padding: '12px 8px', borderBottom: '1px solid #f3f4f6', fontSize: 14 }}>{apt.provider_name}</td>
                  <td style={{ padding: '12px 8px', borderBottom: '1px solid #f3f4f6', fontSize: 14 }}><span className={`pill pill-${apt.appointment_type}`}>{apt.appointment_type.replace(/_/g, ' ')}</span></td>
                  <td style={{ padding: '12px 8px', borderBottom: '1px solid #f3f4f6', fontSize: 14 }}><span className={`pill pill-${apt.status}`}>{apt.status.replace(/_/g, ' ')}</span></td>
                  <td style={{ padding: '12px 8px', borderBottom: '1px solid #f3f4f6', fontSize: 14 }} onClick={e => e.stopPropagation()}>
                    {(apt.status === 'scheduled' || apt.status === 'confirmed') && (
                      <button className="btn btn-primary btn-sm" onClick={() => handleCheckIn(apt.id)} disabled={checkingIn === apt.id}>
                        {checkingIn === apt.id ? 'Checking in...' : 'Check In'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}