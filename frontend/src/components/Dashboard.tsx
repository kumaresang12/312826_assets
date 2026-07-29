import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Users,
  UserCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Activity,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { getDashboardStats, getAppointments, getQueueEntries } from '../api-client';
import type { DashboardStats, AppointmentWithDetails, QueueEntryWithDetails } from '../types';

function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [todayAppointments, setTodayAppointments] = useState<AppointmentWithDetails[]>([]);
  const [queueEntries, setQueueEntries] = useState<QueueEntryWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const today = new Date().toISOString().split('T')[0];
        const [statsData, appointmentsData, queueData] = await Promise.all([
          getDashboardStats(),
          getAppointments({ appointment_date: today, limit: 10 }),
          getQueueEntries({ include_completed: false }),
        ]);
        setStats(statsData);
        setTodayAppointments(appointmentsData);
        setQueueEntries(queueData);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !stats) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">
          <AlertTriangle size={32} />
        </div>
        <h3 className="empty-state-title">Error Loading Dashboard</h3>
        <p className="empty-state-description">{error}</p>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { class: string; label: string }> = {
      SCHEDULED: { class: 'badge-primary', label: 'Scheduled' },
      CONFIRMED: { class: 'badge-teal', label: 'Confirmed' },
      CHECKED_IN: { class: 'badge-success', label: 'Checked In' },
      IN_PROGRESS: { class: 'badge-warning', label: 'In Progress' },
      COMPLETED: { class: 'badge-gray', label: 'Completed' },
      CANCELLED: { class: 'badge-error', label: 'Cancelled' },
      NO_SHOW: { class: 'badge-error', label: 'No Show' },
    };
    const badge = statusMap[status] || { class: 'badge-gray', label: status };
    return <span className={`badge ${badge.class}`}>{badge.label}</span>;
  };

  const getQueueStatusBadge = (status: string) => {
    const statusMap: Record<string, { class: string; label: string }> = {
      WAITING: { class: 'badge-primary', label: 'Waiting' },
      CALLED: { class: 'badge-warning', label: 'Called' },
      IN_VITALS: { class: 'badge-teal', label: 'In Vitals' },
      WITH_DOCTOR: { class: 'badge-purple', label: 'With Doctor' },
      COMPLETED: { class: 'badge-success', label: 'Completed' },
    };
    const badge = statusMap[status] || { class: 'badge-gray', label: status };
    return <span className={`badge ${badge.class}`}>{badge.label}</span>;
  };

  return (
    <div>
      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <Calendar size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Today's Appointments</div>
            <div className="stat-value">{stats?.total_appointments_today || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon success">
            <UserCheck size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Checked In</div>
            <div className="stat-value">{stats?.checked_in_count || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon warning">
            <Clock size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Waiting in Queue</div>
            <div className="stat-value">{stats?.waiting_count || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon teal">
            <Activity size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{stats?.in_progress_count || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon success">
            <CheckCircle2 size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Completed</div>
            <div className="stat-value">{stats?.completed_count || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon error">
            <XCircle size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">No Shows</div>
            <div className="stat-value">{stats?.no_show_count || 0}</div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid-2">
        {/* Today's Appointments */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Today's Appointments</h3>
            <Link to="/appointments" className="btn btn-ghost btn-sm">
              View All <ArrowRight size={16} />
            </Link>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {todayAppointments.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Calendar size={32} />
                </div>
                <p className="empty-state-description">No appointments scheduled for today</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {todayAppointments.slice(0, 5).map((apt) => (
                      <tr key={apt.id}>
                        <td style={{ fontWeight: 500 }}>{apt.start_time}</td>
                        <td>{apt.patient_name}</td>
                        <td>{apt.doctor_name}</td>
                        <td>{getStatusBadge(apt.status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Current Queue */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Current Queue</h3>
            <Link to="/queue" className="btn btn-ghost btn-sm">
              Manage Queue <ArrowRight size={16} />
            </Link>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {queueEntries.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Users size={32} />
                </div>
                <p className="empty-state-description">No patients in queue</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th>Patient</th>
                      <th>Wait Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {queueEntries.slice(0, 5).map((entry) => {
                      const waitMinutes = entry.estimated_wait_minutes || 0;
                      return (
                        <tr key={entry.id}>
                          <td>
                            <span style={{
                              fontWeight: 600,
                              color: entry.priority === 'EMERGENCY' ? 'var(--color-error-600)' : 'var(--color-primary-600)',
                            }}>
                              {entry.token_number}
                            </span>
                          </td>
                          <td>{entry.patient_name}</td>
                          <td>~{waitMinutes} min</td>
                          <td>{getQueueStatusBadge(entry.status)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card" style={{ marginTop: 'var(--spacing-6)' }}>
        <div className="card-header">
          <h3 className="card-title">Quick Actions</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 'var(--spacing-4)', flexWrap: 'wrap' }}>
            <Link to="/appointments" className="btn btn-primary btn-lg">
              <Calendar size={20} />
              New Appointment
            </Link>
            <Link to="/check-in" className="btn btn-success btn-lg">
              <UserCheck size={20} />
              Check-In Patient
            </Link>
            <Link to="/patients" className="btn btn-secondary btn-lg">
              <Users size={20} />
              Register Patient
            </Link>
            <Link to="/queue" className="btn btn-secondary btn-lg">
              <Activity size={20} />
              Manage Queue
            </Link>
          </div>
        </div>
      </div>

      {/* System Stats */}
      <div className="stats-grid" style={{ marginTop: 'var(--spacing-6)' }}>
        <div className="stat-card">
          <div className="stat-icon purple">
            <Users size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Total Patients</div>
            <div className="stat-value">{stats?.total_patients || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon teal">
            <Activity size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Active Doctors</div>
            <div className="stat-value">{stats?.total_doctors || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon primary">
            <Clock size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Avg Wait Time</div>
            <div className="stat-value">
              {stats?.average_wait_time_minutes
                ? `${Math.round(stats.average_wait_time_minutes)} min`
                : 'N/A'}
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon success">
            <Activity size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Active Queues</div>
            <div className="stat-value">{stats?.active_queues || 0}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
