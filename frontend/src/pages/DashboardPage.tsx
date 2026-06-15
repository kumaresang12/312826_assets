import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_overview } from '../api-client';
import type { DashboardOverview } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_overview();
        setOverview(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading-skeleton" style={{height:400,borderRadius:'var(--radius-lg)'}} />;
  if (error) return <div className="card"><div className="card-body" style={{color:'var(--color-danger)'}}>{error}</div></div>;
  if (!overview) return null;
  const rateClass = overview.today_attendance_rate >= 85 ? 'high' : overview.today_attendance_rate >= 70 ? 'medium' : 'low';
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back!</h1>
          <p className="page-subtitle">Here's an overview of today's attendance metrics</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-icon blue">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197" /></svg>
          </div>
          <div className="stat-value">{overview.total_students}</div>
          <div className="stat-label">Total Students</div>
          <div className="stat-trend up">{overview.active_students} active</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance')}>
          <div className="stat-icon green">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
          </div>
          <div className={`stat-value attendance-rate ${rateClass}`}>{overview.today_attendance_rate.toFixed(1)}%</div>
          <div className="stat-label">Today's Attendance Rate</div>
          <div className="stat-trend">{overview.today_sessions} sessions today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/leave-requests?status=pending')}>
          <div className="stat-icon yellow">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          </div>
          <div className="stat-value">{overview.pending_leave_requests}</div>
          <div className="stat-label">Pending Leave Requests</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/devices')}>
          <div className="stat-icon purple">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
          </div>
          <div className="stat-value">{overview.devices_online}</div>
          <div className="stat-label">Devices Online</div>
          <div className="stat-trend down">{overview.devices_offline} offline</div>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header"><h3 className="card-title">Weekly Attendance</h3></div>
          <div className="card-body">
            <div style={{display:'flex',gap:12,justifyContent:'space-between'}}>
              {overview.weekly_attendance_summary.map((d,i) => (
                <div key={i} style={{textAlign:'center',flex:1}}>
                  <div style={{fontSize:12,color:'var(--color-text-muted)',marginBottom:8}}>{d.day}</div>
                  <div style={{height:120,display:'flex',flexDirection:'column',justifyContent:'flex-end',gap:2}}>
                    <div style={{background:'var(--color-success)',height:`${d.present}%`,borderRadius:'var(--radius-sm)',minHeight:4}} title={`Present: ${d.present}`} />
                    <div style={{background:'var(--color-warning)',height:`${d.late}%`,borderRadius:'var(--radius-sm)',minHeight:d.late ? 4 : 0}} title={`Late: ${d.late}`} />
                    <div style={{background:'var(--color-danger)',height:`${d.absent}%`,borderRadius:'var(--radius-sm)',minHeight:d.absent ? 4 : 0}} title={`Absent: ${d.absent}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Recent Alerts</h3></div>
          <div className="card-body">
            {overview.recent_alerts.length === 0 ? (
              <p style={{color:'var(--color-text-muted)'}}>No recent alerts</p>
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:12}}>
                {overview.recent_alerts.slice(0,5).map(alert => (
                  <div key={alert.id} style={{display:'flex',alignItems:'flex-start',gap:12,padding:12,background:'var(--color-bg-tertiary)',borderRadius:'var(--radius-md)'}}>
                    <div style={{width:8,height:8,borderRadius:'50%',background:alert.type === 'warning' ? 'var(--color-warning)' : 'var(--color-info)',marginTop:6,flexShrink:0}} />
                    <div style={{flex:1}}>
                      <p style={{fontSize:14}}>{alert.message}</p>
                      <p style={{fontSize:12,color:'var(--color-text-muted)',marginTop:4}}>{new Date(alert.timestamp).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}