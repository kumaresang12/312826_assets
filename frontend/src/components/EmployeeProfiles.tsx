import { useState, useEffect } from 'react';
import { getEmployees } from '../api-client';
import type { EmployeeWithStats } from '../types';

function EmployeeProfiles() {
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    getEmployees()
      .then(data => {
        setEmployees(data);
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  const filteredEmployees = employees.filter(emp => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return emp.full_name.toLowerCase().includes(query) ||
           emp.email.toLowerCase().includes(query) ||
           emp.skills.some(s => s.toLowerCase().includes(query));
  });

  const getAvatarClass = (code: string) => {
    const codeMap: Record<string, string> = {
      'JD': 'jd',
      'KP': 'kp',
      'SP': 'sp',
      'RT': 'rt',
      'AN': 'an'
    };
    return codeMap[code] || 'jd';
  };

  const getAvailabilityClass = (status: string) => {
    const statusMap: Record<string, string> = {
      'Available': 'available',
      'Busy': 'busy',
      'On Leave': 'on-leave',
      'Unavailable': 'on-leave'
    };
    return statusMap[status] || 'available';
  };

  const formatJoinDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.toLocaleString('en-US', { month: 'short' });
    const year = date.getFullYear();
    return `Joined ${month} ${year}`;
  };

  const formatLeaveDate = (start: string | null, end: string | null) => {
    if (!start || !end) return '';
    const startDate = new Date(start);
    const endDate = new Date(end);
    const startDay = startDate.getDate();
    const endDay = endDate.getDate();
    const month = startDate.toLocaleString('en-US', { month: 'short' });
    return `On leave: ${month} ${startDay}–${endDay}`;
  };

  // Calculate summary stats
  const totalEmployees = employees.length;
  const availableCount = employees.filter(e => e.availability_status === 'Available').length;
  const busyCount = employees.filter(e => e.availability_status === 'Busy').length;
  const onLeaveCount = employees.filter(e => e.availability_status === 'On Leave').length;
  const avgTicketsPerPerson = employees.length > 0 
    ? (employees.reduce((sum, e) => sum + e.active_tickets, 0) / employees.length).toFixed(1)
    : '0';
  const teamAvgResolve = employees.length > 0
    ? (employees.reduce((sum, e) => sum + e.avg_resolve_time_hours, 0) / employees.length).toFixed(1)
    : '0';

  if (loading) {
    return <div className="p-4">Loading...</div>;
  }

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Employees</h1>
        <div className="header-actions">
          <div className="search-input">
            <input 
              type="text" 
              placeholder="🔍 Search employees…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <button className="btn btn-primary btn-lg">
            + Add employee
          </button>
        </div>
      </header>

      <div className="employee-table-container">
        <table className="employee-table">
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
                    <div 
                      className={`assignee-avatar ${getAvatarClass(emp.employee_code)}`}
                      style={{ width: '36px', height: '36px', fontSize: '12px' }}
                    >
                      {emp.employee_code}
                    </div>
                    <div className="employee-details">
                      <strong style={{ fontSize: '13px', color: 'var(--color-gray-900)' }}>
                        {emp.full_name}
                      </strong>
                      <span className="employee-email">{emp.email}</span>
                      <span className="employee-joined">
                        {emp.availability_status === 'On Leave' 
                          ? formatLeaveDate(emp.leave_start_date, emp.leave_end_date)
                          : formatJoinDate(emp.joined_at)
                        }
                      </span>
                    </div>
                  </div>
                </td>
                <td>
                  <div className="role-skills">
                    <span className="role-text">{emp.role} · {emp.department}</span>
                    <div className="skills-tags">
                      {emp.skills.map(skill => (
                        <span key={skill} className="skill-tag">{skill}</span>
                      ))}
                    </div>
                  </div>
                </td>
                <td>
                  <div className="tickets-cell">
                    <strong style={{ fontSize: '14px' }}>{emp.active_tickets}</strong>
                    {emp.critical_tickets > 0 && (
                      <span className="critical-count">{emp.critical_tickets} critical</span>
                    )}
                  </div>
                </td>
                <td>
                  <div className="resolved-cell">
                    <strong style={{ fontSize: '14px' }}>{emp.resolved_this_month}</strong>
                    <span className="resolved-period">this month</span>
                  </div>
                </td>
                <td>
                  <div className="avg-time-cell">
                    <strong style={{ fontSize: '14px' }}>{emp.avg_resolve_time_hours}h</strong>
                    <span className="avg-time-label">avg resolve</span>
                  </div>
                </td>
                <td>
                  <span className={`availability-badge ${getAvailabilityClass(emp.availability_status)}`}>
                    {emp.availability_status}
                  </span>
                </td>
                <td>
                  <div className="action-links">
                    <button className="action-link">View</button>
                    <button className="action-link">Edit</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Summary footer */}
        <div className="page-footer" style={{ marginTop: 'var(--space-4)', borderTop: '1px solid var(--color-gray-200)' }}>
          <div className="stat-item">
            <span className="stat-label">Total employees</span>
            <span className="stat-value">{totalEmployees}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Available</span>
            <span className="stat-value success">{availableCount}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Busy</span>
            <span className="stat-value warning">{busyCount}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">On leave</span>
            <span className="stat-value error">{onLeaveCount}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Avg tickets/person</span>
            <span className="stat-value">{avgTicketsPerPerson}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Team avg resolve</span>
            <span className="stat-value">{teamAvgResolve}h</span>
          </div>
        </div>
      </div>
    </>
  );
}

export default EmployeeProfiles;
