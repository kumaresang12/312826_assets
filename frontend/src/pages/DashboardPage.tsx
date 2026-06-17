import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, list_appointments, list_medical_records } from '../api-client';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ patients: 0, todayAppts: 0, records: 0 });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      try {
        const today = new Date().toISOString().split('T')[0];
        const [patientsRes, apptsRes, recordsRes] = await Promise.all([
          list_patients({ page_size: 1 }),
          list_appointments({ date_from: today, date_to: today, page_size: 1 }),
          list_medical_records({ page_size: 1 })
        ]);
        setStats({
          patients: patientsRes.total,
          todayAppts: apptsRes.total,
          records: recordsRes.total
        });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  const today = new Date().toISOString().split('T')[0];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats.patients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Today's Appointments</div>
          <div className="stat-value">{stats.todayAppts}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/medical-records')}>
          <div className="stat-label">Medical Records</div>
          <div className="stat-value">{stats.records}</div>
        </div>
      </div>
    </div>
  );
}