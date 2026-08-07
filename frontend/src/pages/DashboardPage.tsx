import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_leads, get_overdue_tasks } from '../api-client';
import type { DashboardStats, Lead, Task } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentLeads, setRecentLeads] = useState<Lead[]>([]);
  const [overdueTasks, setOverdueTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, leadsData, tasksData] = await Promise.all([
        get_dashboard_stats(),
        get_recent_leads(5),
        get_overdue_tasks(5)
      ]);
      setStats(statsData);
      setRecentLeads(leadsData);
      setOverdueTasks(tasksData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  const formatCurrency = (val: number | null) => {
    if (val === null || val === undefined) return '-';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
  };
  const formatDate = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString();
  };
  const getPriorityClass = (priority: string) => {
    const map: Record<string, string> = { 'Hot': 'pill-hot', 'Warm': 'pill-warm', 'Cold': 'pill-cold', 'Unqualified': 'pill-unqualified' };
    return map[priority] || 'pill-unqualified';
  };
  const getStatusClass = (status: string) => {
    const map: Record<string, string> = { 'Pending': 'pill-pending', 'In Progress': 'pill-inprogress', 'Completed': 'pill-completed', 'Overdue': 'pill-overdue', 'Escalated': 'pill-escalated' };
    return map[status] || 'pill-pending';
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadData} title="Refresh">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/leads')}>
          <div className="stat-label">Total Leads</div>
          <div className="stat-value">{stats.total_leads}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/leads?priority=Hot')}>
          <div className="stat-label">Hot Leads</div>
          <div className="stat-value hot">{stats.hot_leads}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/leads?priority=Warm')}>
          <div className="stat-label">Warm Leads</div>
          <div className="stat-value warm">{stats.warm_leads}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/leads?priority=Cold')}>
          <div className="stat-label">Cold Leads</div>
          <div className="stat-value cold">{stats.cold_leads}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=Overdue')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value overdue">{stats.overdue_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Tasks</div>
          <div className="stat-value">{stats.pending_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Reps</div>
          <div className="stat-value">{stats.active_reps}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value">{formatCurrency(stats.total_expected_revenue)}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <h3 className="section-title" style={{ marginTop: 0 }}>Recent Leads</h3>
          {recentLeads.length === 0 ? (
            <div className="empty-state"><p>No recent leads</p></div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Company</th>
                    <th>Priority</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLeads.map(lead => (
                    <tr key={lead.id} className="clickable-row" onClick={() => navigate(`/leads/${lead.id}`)}>
                      <td>{lead.first_name} {lead.last_name}</td>
                      <td>{lead.company}</td>
                      <td><span className={`pill ${getPriorityClass(lead.priority)}`}>{lead.priority}</span></td>
                      <td>{formatDate(lead.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card">
          <h3 className="section-title" style={{ marginTop: 0 }}>Overdue Tasks</h3>
          {overdueTasks.length === 0 ? (
            <div className="empty-state"><p>No overdue tasks</p></div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Lead</th>
                    <th>Status</th>
                    <th>Due</th>
                  </tr>
                </thead>
                <tbody>
                  {overdueTasks.map(task => (
                    <tr key={task.id} className="clickable-row" onClick={() => navigate('/tasks?status=Overdue')}>
                      <td>{task.title}</td>
                      <td>{task.lead_name}</td>
                      <td><span className={`pill ${getStatusClass(task.status)}`}>{task.status}</span></td>
                      <td>{new Date(task.due_at).toLocaleDateString()}</td>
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