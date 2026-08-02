import { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import { getEmployees } from '../api-client';
import type { EmployeeWithStats } from '../types';

export default function EmployeeProfiles() {
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    getEmployees().then(data => {
      setEmployees(data);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, []);

  const filteredEmployees = employees.filter(emp => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      emp.name.toLowerCase().includes(query) ||
      emp.email.toLowerCase().includes(query) ||
      emp.role.specialty.toLowerCase().includes(query) ||
      emp.skills.some(skill => skill.toLowerCase().includes(query))
    );
  });

  const stats = {
    total: employees.length,
    available: employees.filter(e => e.availability === 'Available').length,
    busy: employees.filter(e => e.availability === 'Busy').length,
    onLeave: employees.filter(e => e.availability === 'On leave').length,
    avgTickets: employees.length > 0 
      ? (employees.reduce((sum, e) => sum + e.active_tickets, 0) / employees.length).toFixed(1)
      : 0,
    avgResolve: employees.length > 0
      ? (employees.reduce((sum, e) => sum + e.avg_resolve_time, 0) / employees.length).toFixed(1)
      : 0,
  };

  const formatJoinDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.toLocaleDateString('en-US', { month: 'short' });
    const year = date.getFullYear();
    return `Joined ${month} ${year}`;
  };

  const getAvailabilityClass = (status: string) => {
    switch (status) {
      case 'Available': return 'availability-available';
      case 'Busy': return 'availability-busy';
      case 'On leave': return 'availability-on-leave';
      default: return 'availability-unavailable';
    }
  };

  if (loading) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">Employees</h1>
        </header>
        <div className="page-content" style={{ padding: '24px' }}>
          <p>Loading employees...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="main-header">
        <h1 className="main-header-title">Employees</h1>
        <div className="main-header-actions">
          <div className="search-input">
            <Search size={14} color="#9CA3AF" />
            <input
              type="text"
              placeholder="Search employees…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button className="btn btn-primary">
            <Plus size={16} />
            Add employee
          </button>
        </div>
      </header>

      <div className="employees-page">
        <div className="employees-table-wrapper">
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
              {filteredEmployees.map(emp => (
                <tr key={emp.id}>
                  <td>
                    <div className="employee-cell">
                      <span className="avatar avatar-lg" style={{ backgroundColor: emp.avatar_color }}>
                        {emp.initials}
                      </span>
                      <div className="employee-cell-info">
                        <span className="employee-cell-name">{emp.name}</span>
                        <span className="employee-cell-email">{emp.email}</span>
                        {emp.availability === 'On leave' && emp.leave_start && emp.leave_end ? (
                          <span className="employee-cell-joined">
                            On leave: {emp.leave_start.split('-').slice(1).join('/')}–{emp.leave_end.split('-').slice(1).join('/')}
                          </span>
                        ) : (
                          <span className="employee-cell-joined">{formatJoinDate(emp.join_date)}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ marginBottom: '4px' }}>
                      {emp.role.level} {emp.role.title} · {emp.role.specialty}
                    </div>
                    <div className="skill-tags">
                      {emp.skills.map(skill => (
                        <span key={skill} className="skill-tag">{skill}</span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div className="tickets-cell">
                      <span className="tickets-count">{emp.active_tickets}</span>
                      {emp.critical_count > 0 && (
                        <span className="tickets-critical">{emp.critical_count} critical</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="resolved-cell">
                      <span className="resolved-count">{emp.resolved_this_month}</span>
                      <span className="resolved-period">this month</span>
                    </div>
                  </td>
                  <td>
                    <div className="resolved-cell">
                      <span className="resolved-count">{emp.avg_resolve_time}h</span>
                      <span className="resolved-period">avg resolve</span>
                    </div>
                  </td>
                  <td>
                    <span className={`availability-badge ${getAvailabilityClass(emp.availability)}`}>
                      {emp.availability}
                    </span>
                  </td>
                  <td>
                    <div className="action-btns">
                      <button className="btn btn-sm btn-ghost">View</button>
                      <button className="btn btn-sm btn-ghost">Edit</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Stats Footer */}
        <div className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total employees</span>
            <span className="stat-value">{stats.total}</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-label">Available</span>
            <span className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.available}</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-label">Busy</span>
            <span className="stat-value" style={{ color: 'var(--color-medium)' }}>{stats.busy}</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-label">On leave</span>
            <span className="stat-value" style={{ color: 'var(--color-text-muted)' }}>{stats.onLeave}</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-label">Avg tickets/person</span>
            <span className="stat-value">{stats.avgTickets}</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-label">Team avg resolve</span>
            <span className="stat-value">{stats.avgResolve}h</span>
          </div>
        </div>
      </div>
    </>
  );
}
