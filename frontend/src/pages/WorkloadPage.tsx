import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_user, get_user_workload } from '../api-client';
import type { UserResponse, WorkloadSummaryResponse } from '../types';

export default function WorkloadPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [workload, setWorkload] = useState<WorkloadSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) { navigate('/'); return; }
    const load = async () => {
      try {
        const [userData, workloadData] = await Promise.all([get_user(id), get_user_workload(id)]);
        setUser(userData);
        setWorkload(workloadData);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, navigate]);

  if (loading) {
    return (
      <div>
        <div className="skeleton" style={{ height: '200px' }} />
      </div>
    );
  }

  if (!user || !workload) {
    return <div className="card"><div className="card-body">User not found</div></div>;
  }

  return (
    <div>
      <a className="back-link" onClick={() => navigate(-1)}>← Back</a>
      <h1 className="page-title">{user.full_name} - Workload</h1>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{workload.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card accent">
          <div className="stat-value">{workload.new_tasks}</div>
          <div className="stat-label">New Tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{workload.in_progress_tasks}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-value">{workload.overdue_tasks}</div>
          <div className="stat-label">Overdue</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{workload.completed_today}</div>
          <div className="stat-label">Completed Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{workload.avg_completion_time_hours?.toFixed(1) || '-'}</div>
          <div className="stat-label">Avg Completion (hrs)</div>
        </div>
      </div>
    </div>
  );
}