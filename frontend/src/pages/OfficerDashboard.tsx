import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { Layout, StatusBadge, LoadingOverlay } from '../components';
import { getOfficers, getOfficerDashboard, listApplications } from '../api-client';
import type { LoanOfficer, OfficerDashboard, ApplicationListItem } from '../types';

export function OfficerDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [officer, setOfficer] = useState<LoanOfficer | null>(null);
  const [dashboard, setDashboard] = useState<OfficerDashboard | null>(null);
  const [recentApplications, setRecentApplications] = useState<ApplicationListItem[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        // Get first officer for demo
        const officers = await getOfficers();
        if (officers.length > 0) {
          const firstOfficer = officers[0];
          setOfficer(firstOfficer);

          // Get dashboard stats
          const dashboardData = await getOfficerDashboard(firstOfficer.id);
          setDashboard(dashboardData);

          // Get recent applications
          const apps = await listApplications({ officer_id: firstOfficer.id });
          setRecentApplications(apps.slice(0, 5));
        }
      } catch (error) {
        console.error('Failed to load dashboard:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const currentUser = officer
    ? {
        name: `${officer.first_name} ${officer.last_name}`,
        email: officer.email,
        role: officer.role,
      }
    : {
        name: 'Loan Officer',
        email: 'officer@lmp.com',
        role: 'SENIOR',
      };

  if (loading) {
    return (
      <Layout userType="officer" title="Dashboard" currentUser={currentUser}>
        <LoadingOverlay />
      </Layout>
    );
  }

  return (
    <Layout
      userType="officer"
      title="Officer Dashboard"
      subtitle={`Welcome back, ${currentUser.name}`}
      currentUser={currentUser}
    >
      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon yellow">
              <Clock size={20} />
            </div>
          </div>
          <div className="stat-card-value">{dashboard?.pending_applications || 0}</div>
          <div className="stat-card-label">Pending Review</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon blue">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="stat-card-value">{dashboard?.reviewed_today || 0}</div>
          <div className="stat-card-label">Reviewed Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon green">
              <CheckCircle size={20} />
            </div>
          </div>
          <div className="stat-card-value">{dashboard?.approved_count || 0}</div>
          <div className="stat-card-label">Approved</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon red">
              <XCircle size={20} />
            </div>
          </div>
          <div className="stat-card-value">{dashboard?.rejected_count || 0}</div>
          <div className="stat-card-label">Rejected</div>
        </div>
      </div>

      {/* Status Distribution */}
      {dashboard?.applications_by_status && Object.keys(dashboard.applications_by_status).length > 0 && (
        <div className="card mb-6">
          <div className="card-header">
            <h2 className="card-title">Applications by Status</h2>
          </div>
          <div className="card-body">
            <div className="flex flex-wrap gap-4">
              {Object.entries(dashboard.applications_by_status).map(([status, count]) => (
                <div
                  key={status}
                  className="p-4"
                  style={{
                    background: 'var(--bg-secondary)',
                    borderRadius: 'var(--radius-lg)',
                    minWidth: '120px',
                    textAlign: 'center',
                  }}
                >
                  <div className="font-semibold text-xl">{count}</div>
                  <div className="text-sm text-secondary mt-1">
                    {status.replace('_', ' ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recent Applications */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <div>
            <h2 className="card-title">My Applications</h2>
            <p className="card-subtitle">Applications assigned to you</p>
          </div>
          <Link to="/officer/queue" className="btn btn-primary">
            View All
          </Link>
        </div>
        <div className="table-container">
          {recentApplications.length === 0 ? (
            <div className="empty-state">
              <FileText className="empty-state-icon" />
              <h3 className="empty-state-title">No applications assigned</h3>
              <p className="empty-state-description">
                New applications will appear here once they are assigned to you.
              </p>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Customer</th>
                  <th>Loan Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>SLA</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {recentApplications.map((app) => {
                  const isOverdue = app.sla_deadline && new Date(app.sla_deadline) < new Date();
                  return (
                    <tr key={app.id}>
                      <td>
                        <span className="font-medium">
                          {app.id.slice(0, 8).toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <div className="font-medium">{app.customer_name}</div>
                        <div className="text-xs text-secondary">{app.customer_email}</div>
                      </td>
                      <td>
                        <span className="badge badge-blue">{app.loan_type}</span>
                      </td>
                      <td className="font-medium">
                        ${parseFloat(app.requested_amount).toLocaleString()}
                      </td>
                      <td>
                        <StatusBadge status={app.status} />
                      </td>
                      <td>
                        {app.sla_deadline ? (
                          <span className={`text-sm ${isOverdue ? 'text-error' : 'text-secondary'}`}>
                            {isOverdue ? 'Overdue' : new Date(app.sla_deadline).toLocaleDateString()}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>
                        <Link
                          to={`/officer/applications/${app.id}`}
                          className="btn btn-primary btn-sm"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  );
}
