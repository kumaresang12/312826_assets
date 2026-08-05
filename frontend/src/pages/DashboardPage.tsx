import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_job_requisitions, get_applications, get_interviews, get_offers } from '../api-client';

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalJobs: 0,
    pendingApplications: 0,
    todayInterviews: 0,
    pendingOffers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];
      
      const [jobs, apps, interviews, offers] = await Promise.all([
        get_job_requisitions({ status: 'PUBLISHED' }),
        get_applications({ screening_status: 'PENDING' }),
        get_interviews({ date_from: today, date_to: today }),
        get_offers({ status: 'PENDING_APPROVAL' }),
      ]);

      setStats({
        totalJobs: jobs.total,
        pendingApplications: apps.total,
        todayInterviews: interviews.total,
        pendingOffers: offers.total,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading dashboard...</div>;
  }

  if (error) {
    return <div className="toast toast-error">Error: {error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/job-requisitions')}>
          <div className="stat-number">{stats.totalJobs}</div>
          <div className="stat-label">Active Job Requisitions</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/applications?screening_status=PENDING')}>
          <div className="stat-number">{stats.pendingApplications}</div>
          <div className="stat-label">Pending Applications</div>
        </div>
        
        <div className="stat-card" onClick={() => {
          const today = new Date().toISOString().split('T')[0];
          navigate(`/interviews?date_from=${today}&date_to=${today}`);
        }}>
          <div className="stat-number">{stats.todayInterviews}</div>
          <div className="stat-label">Today's Interviews</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/offers?status=PENDING_APPROVAL')}>
          <div className="stat-number">{stats.pendingOffers}</div>
          <div className="stat-label">Pending Offers</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Activity</h2>
        </div>
        <div className="card-content">
          <p>Quick overview of recruitment pipeline status and recent updates.</p>
        </div>
      </div>
    </div>
  );
}