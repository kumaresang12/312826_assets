import { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import { getEmployees } from '../api-client';
import type { EmployeeListResponse } from '../types';

function getAvatarColor(name: string): string {
  const colors = ['avatar-indigo', 'avatar-green', 'avatar-pink', 'avatar-orange', 'avatar-blue'];
  const index = name.charCodeAt(0) % colors.length;
  return colors[index];
}

function getInitials(name: string): string {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return parts[0][0] + parts[1][0];
  }
  return name.substring(0, 2).toUpperCase();
}

function formatJoinDate(dateStr: string): string {
  const date = new Date(dateStr);
  return `Joined ${date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
}

export default function EmployeeProfiles() {
  const [data, setData] = useState<EmployeeListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async (search?: string) => {
    setLoading(true);
    try {
      const response = await getEmployees(search);
      setData(response);
    } catch (error) {
      console.error('Failed to load employees:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData(searchQuery || undefined);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  return (
    <div className="main-content">
      {/* Header */}
      <header className="page-header">
        <h1 className="page-header-title">Employees</h1>
        <div className="page-header-actions">
          <div className="search-input">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="🔍 Search employees…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button className="btn btn-primary">
            <Plus size={14} />
            Add employee
          </button>
        </div>
      </header>

      {/* Table */}
      <div className="table-container">
        {loading ? (
          <div className="loading">Loading employees...</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>ROLE / SKILLS</th>
                <th>ACTIVE TICKETS</th>
                <th>RESOLVED</th>
                <th>AVG TIME</th>
                <th>AVAILABILITY</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((employee) => (
                <tr key={employee.id}>
                  <td>
                    <div className="employee-info">
                      <div className={`avatar avatar-lg ${getAvatarColor(employee.name)}`}>
                        {getInitials(employee.name)}
                      </div>
                      <div className="employee-details">
                        <div className="employee-name">{employee.name}</div>
                        <div className="employee-email">{employee.email}</div>
                        <div className="employee-join-date">
                          {employee.availability === 'on_leave' && employee.leave_end_date
                            ? `On leave: ${new Date(employee.leave_end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                            : formatJoinDate(employee.joined_at)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div>
                      <div style={{ marginBottom: 'var(--space-2)' }}>
                        {employee.role} · {employee.specialty}
                      </div>
                      <div>
                        {employee.skills.map((skill) => (
                          <span key={skill} className="skill-tag">{skill}</span>
                        ))}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="tickets-count">
                      <span className="main">{employee.stats.active_tickets}</span>
                      {employee.stats.critical_tickets > 0 && (
                        <span className="sub">{employee.stats.critical_tickets} critical</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="resolve-stat">
                      <span className="main">{employee.stats.resolved_this_month}</span>
                      <span className="sub">this month</span>
                    </div>
                  </td>
                  <td>
                    <div className="resolve-stat">
                      <span className="main">{employee.stats.avg_resolve_time_hours}h</span>
                      <span className="sub">avg resolve</span>
                    </div>
                  </td>
                  <td>
                    <span className={`availability-badge ${employee.availability.replace('_', '-')}`}>
                      {employee.availability === 'on_leave' ? 'On leave' : 
                       employee.availability.charAt(0).toUpperCase() + employee.availability.slice(1)}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                      <button className="btn btn-link">View</button>
                      <button className="btn btn-link">Edit</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer Summary */}
      {data && (
        <div className="table-footer">
          <div className="footer-stat">
            <span className="footer-stat-label">Total employees</span>
            <span className="footer-stat-value">{data.summary.total}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-stat-label">Available</span>
            <span className="footer-stat-value success">{data.summary.available}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-stat-label">Busy</span>
            <span className="footer-stat-value warning">{data.summary.busy}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-stat-label">On leave</span>
            <span className="footer-stat-value">{data.summary.on_leave}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-stat-label">Avg tickets/person</span>
            <span className="footer-stat-value">{data.summary.avg_tickets_per_person}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-stat-label">Team avg resolve</span>
            <span className="footer-stat-value">{data.summary.team_avg_resolve_time}h</span>
          </div>
        </div>
      )}
    </div>
  );
}
