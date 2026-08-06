import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  CreditCard,
  Clock,
  DollarSign,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { Layout, StatusBadge, LoadingOverlay } from '../components';
import { listApplications } from '../api-client';
import type { ApplicationListItem, Loan } from '../types';

export function CustomerDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<ApplicationListItem[]>([]);
  const [loans] = useState<Loan[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        // Get all applications to find a customer ID
        const allApps = await listApplications();
        if (allApps.length > 0) {
          // Find a customer from the applications
          const firstApp = allApps[0];
          // Get customer applications
          const customerApps = allApps.filter(
            (app) => app.customer_email === firstApp.customer_email
          );
          setApplications(customerApps.slice(0, 5));


        } else {
          setApplications([]);
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const currentUser = {
    name: 'John Doe',
    email: 'john.doe@email.com',
  };

  if (loading) {
    return (
      <Layout userType="customer" title="Dashboard" currentUser={currentUser}>
        <LoadingOverlay />
      </Layout>
    );
  }

  return (
    <Layout
      userType="customer"
      title="Dashboard"
      subtitle="Welcome back, John"
      currentUser={currentUser}
      headerActions={
        <Link to="/apply" className="btn btn-primary">
          <Plus size={16} />
          Apply for Loan
        </Link>
      }
    >
      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon blue">
              <FileText size={20} />
            </div>
          </div>
          <div className="stat-card-value">{applications.length}</div>
          <div className="stat-card-label">Total Applications</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon green">
              <CreditCard size={20} />
            </div>
          </div>
          <div className="stat-card-value">{loans.length}</div>
          <div className="stat-card-label">Active Loans</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon yellow">
              <Clock size={20} />
            </div>
          </div>
          <div className="stat-card-value">
            {applications.filter((a) => a.status !== 'APPROVED' && a.status !== 'REJECTED' && a.status !== 'DISBURSED' && a.status !== 'CLOSED').length}
          </div>
          <div className="stat-card-label">Pending Applications</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon red">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="stat-card-value">
            ${loans.reduce((sum, l) => sum + parseFloat(l.total_repayment || '0'), 0).toLocaleString()}
          </div>
          <div className="stat-card-label">Total Outstanding</div>
        </div>
      </div>

      {/* Recent Applications */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <div>
            <h2 className="card-title">Recent Applications</h2>
            <p className="card-subtitle">Your latest loan applications</p>
          </div>
          <Link to="/applications" className="btn btn-secondary">
            View All
            <ArrowRight size={16} />
          </Link>
        </div>
        <div className="table-container">
          {applications.length === 0 ? (
            <div className="empty-state">
              <FileText className="empty-state-icon" />
              <h3 className="empty-state-title">No applications yet</h3>
              <p className="empty-state-description">
                Start your journey by applying for a loan today.
              </p>
              <Link to="/apply" className="btn btn-primary">
                <Plus size={16} />
                Apply for Loan
              </Link>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Loan Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td>
                      <span className="font-medium">
                        {app.id.slice(0, 8).toUpperCase()}
                      </span>
                    </td>
                    <td>{app.loan_type}</td>
                    <td>${parseFloat(app.requested_amount).toLocaleString()}</td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="text-secondary">
                      {new Date(app.created_at).toLocaleDateString()}
                    </td>
                    <td>
                      <Link
                        to={`/applications/${app.id}`}
                        className="btn btn-ghost btn-sm"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  );
}
