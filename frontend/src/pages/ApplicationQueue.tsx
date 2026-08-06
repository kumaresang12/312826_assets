import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, AlertTriangle } from 'lucide-react';
import { Layout, StatusBadge, LoadingOverlay } from '../components';
import { listApplications, getOfficers } from '../api-client';
import type { ApplicationListItem, LoanOfficer } from '../types';

export function ApplicationQueuePage() {
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<ApplicationListItem[]>([]);
  const [officer, setOfficer] = useState<LoanOfficer | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'sla'>('date');

  useEffect(() => {
    async function loadData() {
      try {
        // Get officer
        const officers = await getOfficers();
        if (officers.length > 0) {
          setOfficer(officers[0]);
        }

        // Get all applications (in real app, would filter by officer)
        const apps = await listApplications();
        setApplications(apps);
      } catch (error) {
        console.error('Failed to load applications:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Filter and sort applications
  const filteredApplications = applications
    .filter((app) => {
      if (statusFilter && app.status !== statusFilter) return false;
      if (typeFilter && app.loan_type !== typeFilter) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          app.id.toLowerCase().includes(query) ||
          app.customer_name.toLowerCase().includes(query) ||
          app.customer_email.toLowerCase().includes(query)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'amount') {
        return parseFloat(b.requested_amount) - parseFloat(a.requested_amount);
      }
      if (sortBy === 'sla') {
        if (!a.sla_deadline) return 1;
        if (!b.sla_deadline) return -1;
        return new Date(a.sla_deadline).getTime() - new Date(b.sla_deadline).getTime();
      }
      // Default: date
      const dateA = a.submitted_at || a.created_at;
      const dateB = b.submitted_at || b.created_at;
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    });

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
      <Layout userType="officer" title="Application Queue" currentUser={currentUser}>
        <LoadingOverlay />
      </Layout>
    );
  }

  const pendingCount = applications.filter(
    (a) =>
      a.status !== 'APPROVED' &&
      a.status !== 'REJECTED' &&
      a.status !== 'DRAFT' &&
      a.status !== 'DISBURSED' &&
      a.status !== 'CLOSED'
  ).length;

  return (
    <Layout
      userType="officer"
      title="Application Queue"
      subtitle={`${pendingCount} applications pending review`}
      currentUser={currentUser}
    >
      {/* Filters */}
      <div className="card mb-6">
        <div className="card-body">
          <div className="filters-bar">
            <div className="search-bar" style={{ flex: 1, maxWidth: '350px' }}>
              <Search className="search-bar-icon" />
              <input
                type="text"
                placeholder="Search by ID, name, or email..."
                className="form-input"
                style={{ paddingLeft: '40px' }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="DOCS_REQUESTED">Docs Requested</option>
              <option value="CREDIT_CHECK">Credit Check</option>
              <option value="RISK_ASSESSED">Risk Assessed</option>
              <option value="ESCALATED">Escalated</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
            <select
              className="form-select"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">All Loan Types</option>
              <option value="PERSONAL">Personal</option>
              <option value="HOME">Home</option>
              <option value="AUTO">Auto</option>
              <option value="SME">SME</option>
            </select>
            <select
              className="form-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            >
              <option value="date">Sort by Date</option>
              <option value="amount">Sort by Amount</option>
              <option value="sla">Sort by SLA</option>
            </select>
          </div>
        </div>
      </div>

      {/* Applications Table */}
      <div className="card">
        <div className="table-container">
          {filteredApplications.length === 0 ? (
            <div className="empty-state">
              <Filter className="empty-state-icon" />
              <h3 className="empty-state-title">No applications found</h3>
              <p className="empty-state-description">
                Try adjusting your filters to find what you're looking for.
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
                  <th>Submitted</th>
                  <th>SLA</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.map((app) => {
                  const isOverdue =
                    app.sla_deadline && new Date(app.sla_deadline) < new Date();
                  const isUrgent =
                    app.sla_deadline &&
                    !isOverdue &&
                    new Date(app.sla_deadline).getTime() - Date.now() < 24 * 60 * 60 * 1000;

                  return (
                    <tr key={app.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          {(isOverdue || isUrgent) && (
                            <AlertTriangle
                              size={16}
                              className={isOverdue ? 'text-error' : 'text-warning'}
                            />
                          )}
                          <span className="font-medium">
                            {app.id.slice(0, 8).toUpperCase()}
                          </span>
                        </div>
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
                      <td className="text-sm text-secondary">
                        {app.submitted_at
                          ? new Date(app.submitted_at).toLocaleDateString()
                          : '-'}
                      </td>
                      <td>
                        {app.sla_deadline ? (
                          <span
                            className={`text-sm font-medium ${
                              isOverdue
                                ? 'text-error'
                                : isUrgent
                                ? 'text-warning'
                                : 'text-secondary'
                            }`}
                          >
                            {isOverdue
                              ? 'Overdue'
                              : new Date(app.sla_deadline).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-secondary">-</span>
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
        {filteredApplications.length > 0 && (
          <div className="card-footer">
            <div className="pagination">
              <span className="pagination-info">
                Showing {filteredApplications.length} of {applications.length} applications
              </span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled>
                  Previous
                </button>
                <button className="btn btn-secondary btn-sm" disabled>
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
