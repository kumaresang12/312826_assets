import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_bed_stats, list_medications, list_patients } from '../api-client';
import type { BedStatsResponse, MedicationResponse, PatientResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<BedStatsResponse | null>(null);
  const [pendingMeds, setPendingMeds] = useState<MedicationResponse[]>([]);
  const [recentPatients, setRecentPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, medsData, patientsData] = await Promise.all([
        get_bed_stats(),
        list_medications({ status: 'scheduled', page_size: 5 }),
        list_patients({ status: 'admitted', page_size: 5 }),
      ]);
      setStats(statsData);
      setPendingMeds(medsData.items);
      setRecentPatients(patientsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  const formatDate = (d: string) => new Date(d).toLocaleString();
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/beds')}>
            <div className="stat-card-header">
              <span className="stat-label">Total Beds</span>
              <div className="stat-icon blue">🛏️</div>
            </div>
            <div className="stat-value">{stats.total_beds}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/beds?status=occupied')}>
            <div className="stat-card-header">
              <span className="stat-label">Occupied</span>
              <div className="stat-icon red">🔴</div>
            </div>
            <div className="stat-value">{stats.occupied}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/beds?status=vacant')}>
            <div className="stat-card-header">
              <span className="stat-label">Vacant</span>
              <div className="stat-icon green">🟢</div>
            </div>
            <div className="stat-value">{stats.vacant}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/medications?status=scheduled')}>
            <div className="stat-card-header">
              <span className="stat-label">Pending Medications</span>
              <div className="stat-icon yellow">💊</div>
            </div>
            <div className="stat-value">{pendingMeds.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-label">Occupancy Rate</span>
              <div className="stat-icon blue">📈</div>
            </div>
            <div className="stat-value">{(stats.occupancy_rate * 100).toFixed(1)}%</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-label">Isolation Beds</span>
              <div className="stat-icon yellow">⚠️</div>
            </div>
            <div className="stat-value">{stats.isolation_beds_occupied}/{stats.isolation_beds_total}</div>
          </div>
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="section-header">
            <h3 className="section-title">Pending Medications</h3>
            <button className="btn btn-sm btn-secondary" onClick={() => navigate('/medications?status=scheduled')}>View All</button>
          </div>
          {pendingMeds.length === 0 ? (
            <div className="empty-state"><p>No pending medications</p></div>
          ) : (
            <table className="data-table">
              <thead><tr><th>Patient</th><th>Drug</th><th>Scheduled</th></tr></thead>
              <tbody>
                {pendingMeds.map(m => (
                  <tr key={m.id}>
                    <td>{m.patient_name}</td>
                    <td>{m.drug_name}</td>
                    <td>{formatDate(m.scheduled_time)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <div className="section-header">
            <h3 className="section-title">Recent Admissions</h3>
            <button className="btn btn-sm btn-secondary" onClick={() => navigate('/patients')}>View All</button>
          </div>
          {recentPatients.length === 0 ? (
            <div className="empty-state"><p>No admitted patients</p></div>
          ) : (
            <table className="data-table">
              <thead><tr><th>Patient</th><th>Ward</th><th>Acuity</th></tr></thead>
              <tbody>
                {recentPatients.map(p => (
                  <tr key={p.id} onClick={() => navigate(`/patients/${p.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{p.full_name}</td>
                    <td>{p.ward || '-'}</td>
                    <td><span className={`pill pill-${p.acuity_level <= 2 ? 'low' : p.acuity_level === 3 ? 'medium' : p.acuity_level === 4 ? 'high' : 'critical'}`}>{p.acuity_level}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}