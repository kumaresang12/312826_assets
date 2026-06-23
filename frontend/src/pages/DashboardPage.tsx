import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, EncounterResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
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
  const getEncounterStatusPill = (status: string) => {
    const classes: Record<string, string> = {
      SCHEDULED: 'pill pill-blue',
      IN_PROGRESS: 'pill pill-yellow',
      COMPLETED: 'pill pill-green',
      CANCELLED: 'pill pill-red',
    };
    return <span className={classes[status] || 'pill pill-gray'}>{status}</span>;
  };
  const columns: Column<EncounterResponse>[] = [
    { key: 'encounter_date', header: 'Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'patient_name', header: 'Patient' },
    { key: 'patient_mrn', header: 'MRN' },
    { key: 'encounter_type', header: 'Type' },
    { key: 'chief_complaint', header: 'Chief Complaint' },
    { key: 'status', header: 'Status', render: (v) => getEncounterStatusPill(String(v)) },
  ];
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-icon patients">👥</div>
          <div className="stat-value">{stats.total_patients}</div>
          <div className="stat-label">Total Patients</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/encounters?status=IN_PROGRESS')}>
          <div className="stat-icon encounters">🏥</div>
          <div className="stat-value">{stats.active_encounters}</div>
          <div className="stat-label">Active Encounters</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/medications?status=PENDING')}>
          <div className="stat-icon medications">💊</div>
          <div className="stat-value">{stats.pending_medication_orders}</div>
          <div className="stat-label">Pending Medications</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/encounters?status=COMPLETED')}>
          <div className="stat-icon completed">✅</div>
          <div className="stat-value">{stats.completed_encounters_today}</div>
          <div className="stat-label">Completed Today</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>Recent Encounters</h2>
        <DataTable
          data={stats.recent_encounters}
          columns={columns}
          keyField="id"
          onRowClick={(row) => navigate(`/encounters/${row.id}`)}
        />
      </div>
    </div>
  );
}