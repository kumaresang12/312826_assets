import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, Eye, Edit } from 'lucide-react';
import { getEmployees, getEmployeesSummary } from '../api-client';
import type { Employee, EmployeesSummary, EmployeeAvailability } from '../types';

function getAvailabilityBadgeClass(availability: EmployeeAvailability): string {
  switch (availability) {
    case 'Available':
      return 'badge-success';
    case 'Busy':
      return 'badge-warning';
    case 'Unavailable':
      return 'badge-danger';
    case 'On leave':
      return 'badge-gray';
    default:
      return 'badge-gray';
  }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function EmployeeProfiles() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [summary, setSummary] = useState<EmployeesSummary | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [search]);

  async function loadData() {
    setLoading(true);
    try {
      const [employeesData, summaryData] = await Promise.all([
        getEmployees(search || undefined),
        getEmployeesSummary(),
      ]);
      setEmployees(employeesData);
      setSummary(summaryData);
    } catch (error) {
      console.error('Failed to load employees:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Employee Profiles</h1>
            <p className="page-subtitle">Manage team members and track performance</p>
          </div>
          <Link to="/employees/new" className="btn btn-primary">
            <Plus size={16} />
            Add employee
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="stats-grid" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="stat-card">
            <div className="stat-card-title">Total Employees</div>
            <div className="stat-card-value">{summary.total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-title">On Leave</div>
            <div className="stat-card-value">{summary.on_leave}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-title">Avg. Tickets/Person</div>
            <div className="stat-card-value">{summary.avg_tickets_per_person}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-title">Team Avg. Resolve</div>
            <div className="stat-card-value">{summary.team_avg_resolve_time}h</div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="search-input-wrapper" style={{ width: '300px' }}>
            <Search />
            <input
              type="text"
              className="form-input search-input"
              placeholder="Search employees…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Role / Skills</th>
                <th>Active Tickets</th>
                <th>Resolved</th>
                <th>Avg. Time</th>
                <th>Availability</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem' }}>
                    <span className="loading-spinner"></span>
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-gray-500)' }}>
                    No employees found
                  </td>
                </tr>
              ) : (
                employees.map((employee) => (
                  <tr key={employee.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                        <div
                          className="avatar avatar-md"
                          style={{ backgroundColor: employee.avatar_color }}
                        >
                          {employee.initials}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500, color: 'var(--color-gray-900)' }}>
                            {employee.name}
                          </div>
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                            {employee.email}
                          </div>
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-400)' }}>
                            Joined {formatDate(employee.joined_at)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div>
                        <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 500, marginBottom: 'var(--space-1)' }}>
                          {employee.role}
                        </div>
                        <div className="skill-tags">
                          {employee.skills.slice(0, 3).map((skill) => (
                            <span key={skill} className="skill-tag">{skill}</span>
                          ))}
                          {employee.skills.length > 3 && (
                            <span className="skill-tag" style={{ backgroundColor: 'var(--color-gray-200)' }}>
                              +{employee.skills.length - 3}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <span style={{ fontWeight: 600, fontSize: 'var(--font-size-lg)' }}>
                          {employee.active_tickets}
                        </span>
                        {employee.active_tickets > 5 && (
                          <span className="badge badge-danger" style={{ fontSize: '10px' }}>High</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div>
                        <span style={{ fontWeight: 600 }}>{employee.resolved_tickets}</span>
                        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', marginLeft: 'var(--space-1)' }}>
                          this month
                        </span>
                      </div>
                    </td>
                    <td>{employee.avg_resolve_time}h</td>
                    <td>
                      <div>
                        <span className={`badge ${getAvailabilityBadgeClass(employee.availability)}`}>
                          {employee.availability}
                        </span>
                        {employee.availability === 'On leave' && employee.leave_return_date && (
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', marginTop: 'var(--space-1)' }}>
                            Returns {formatDate(employee.leave_return_date)}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => navigate(`/employees/${employee.id}`)}
                        >
                          <Eye size={14} />
                          View
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => navigate(`/employees/${employee.id}/edit`)}
                        >
                          <Edit size={14} />
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
