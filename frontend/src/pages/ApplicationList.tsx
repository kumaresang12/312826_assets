import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Filter, Search } from 'lucide-react';
import { Layout, StatusBadge, LoadingOverlay } from '../components';
import { listApplications } from '../api-client';
import type { ApplicationListItem } from '../types';

export function ApplicationListPage() {
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<ApplicationListItem[]>([]);
  const [filteredApplications, setFilteredApplications] = useState<ApplicationListItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const data = await listApplications();
        setApplications(data);
        setFilteredApplications(data);
      } catch (error) {
        console.error('Failed to load applications:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    let filtered = applications;

    if (statusFilter) {
      filtered = filtered.filter((app) => app.status === statusFilter);
    }

    if (typeFilter) {
      filtered = filtered.filter((app) => app.loan_type === typeFilter);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (app) =>
          app.id.toLowerCase().includes(query) ||
          app.customer_name.toLowerCase().includes(query)
      );
    }

    setFilteredApplications(filtered);
  }, [applications, statusFilter, typeFilter, searchQuery]);

  const currentUser = {
    name: 'John Doe',
    email: 'john.doe@email.com',
  };

  if (loading) {
    return (
      <Layout userType="customer" title="My Applications" currentUser={currentUser}>
        <LoadingOverlay />
      </Layout>
    );
  }

  return (
    <Layout
      userType="customer"
      title="My Applications"
      subtitle={`${filteredApplications.length} application${filteredApplications.length !== 1 ? 's' : ''}`}
      currentUser={currentUser}
      headerActions={
        <Link to="/apply" className="btn btn-primary">
          <Plus size={16} />
          New Application
        </Link>
      }
    >
      {/* Filters */}
      <div className="card mb-6">
        <div className="card-body">
          <div className="filters-bar">
            <div className="search-bar" style={{ flex: 1, maxWidth: '300px' }}>
              <Search className="search-bar-icon" />
              <input
                type="text"
                placeholder="Search by ID or name..."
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
              <option value="DRAFT">Draft</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="DOCS_REQUESTED">Docs Requested</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="DISBURSED">Disbursed</option>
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
                {applications.length === 0
                  ? 'You haven\'t submitted any loan applications yet.'
                  : 'Try adjusting your filters to find what you\'re looking for.'}
              </p>
              {applications.length === 0 && (
                <Link to="/apply" className="btn btn-primary">
                  <Plus size={16} />
                  Apply for Loan
                </Link>
              )}
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Loan Type</th>
                  <th>Amount Requested</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.map((app) => (
                  <tr key={app.id}>
                    <td>
                      <span className="font-medium">
                        {app.id.slice(0, 8).toUpperCase()}
                      </span>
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
                    <td className="text-secondary text-sm">
                      {app.submitted_at
                        ? new Date(app.submitted_at).toLocaleDateString()
                        : 'Not submitted'}
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <Link
                          to={`/applications/${app.id}`}
                          className="btn btn-secondary btn-sm"
                        >
                          View Details
                        </Link>
                        {app.status === 'DRAFT' && (
                          <Link
                            to={`/apply?edit=${app.id}`}
                            className="btn btn-primary btn-sm"
                          >
                            Continue
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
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
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
