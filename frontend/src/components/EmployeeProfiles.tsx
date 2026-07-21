import { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import { getEmployees, getTeamStats } from '../api-client';
import type { Employee, TeamStats } from '../types';

export default function EmployeeProfiles() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [stats, setStats] = useState<TeamStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadData();
  }, [searchQuery]);

  const loadData = async () => {
    try {
      const [employeesData, statsData] = await Promise.all([
        getEmployees(searchQuery || undefined),
        getTeamStats(),
      ]);
      setEmployees(employeesData.items);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAvatarClass = (name: string): string => {
    const colors = ['avatar-primary', 'avatar-success', 'avatar-pink'];
    const index = name.charCodeAt(0) % colors.length;
    return `avatar avatar-lg ${colors[index]}`;
  };

  const getInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const getAvailabilityClass = (availability: string) => {
    return `availability-badge ${availability}`;
  };

  const getAvailabilityLabel = (availability: string) => {
    switch (availability) {
      case 'available': return 'Available';
      case 'busy': return 'Busy';
      case 'on_leave': return 'On leave';
      default: return 'Unavailable';
    }
  };

  if (loading) {
    return <div className="loading">Loading employees...</div>;
  }

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Employees</h1>
        <div className="header-actions">
          <div className="search-input">
            <Search size={14} color="#9CA3AF" />
            <input
              type="text"
              placeholder="Search employees…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button className="btn btn-primary btn-lg">
            <Plus size={16} />
            Add employee
          </button>
        </div>
      </header>

      <div className="table-container">
        <div className="table-header employee-table-header">
          <span>EMPLOYEE</span>
          <span>ROLE / SKILLS</span>
          <span>ACTIVE TICKETS</span>
          <span>RESOLVED</span>
          <span>AVG TIME</span>
          <span>AVAILABILITY</span>
          <span>ACTIONS</span>
        </div>
        <div className="table-content full">
          {employees.map((emp) => (
            <div key={emp.id} className="table-row employee-table-row">
              <div className="employee-cell">
                <span className={getAvatarClass(emp.name)}>{getInitials(emp.name)}</span>
                <div className="employee-cell-info">
                  <div className="employee-cell-name">{emp.name}</div>
                  <div className="employee-cell-email">{emp.email}</div>
                  {emp.availability === 'on_leave' && emp.leave_start && emp.leave_end ? (
                    <div className="employee-cell-joined">On leave: {emp.leave_start}–{emp.leave_end}</div>
                  ) : (
                    <div className="employee-cell-joined">Joined {emp.joined_date}</div>
                  )}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--color-gray-700)', marginBottom: 4 }}>
                  {emp.role} · {emp.department}
                </div>
                <div className="skill-tags">
                  {emp.skills.slice(0, 3).map(skill => (
                    <span key={skill} className="skill-tag">{skill}</span>
                  ))}
                </div>
              </div>
              <div className="ticket-count">
                <span className="ticket-count-main">{emp.active_tickets}</span>
                {emp.critical_tickets > 0 && (
                  <span className="ticket-count-critical">{emp.critical_tickets} critical</span>
                )}
              </div>
              <div className="ticket-count">
                <span className="ticket-count-main">{emp.resolved_this_month}</span>
                <span className="text-muted" style={{ fontSize: 10 }}>this month</span>
              </div>
              <div className="ticket-count">
                <span className="ticket-count-main">{emp.avg_resolve_time}h</span>
                <span className="text-muted" style={{ fontSize: 10 }}>avg resolve</span>
              </div>
              <div>
                <span className={getAvailabilityClass(emp.availability)}>
                  {getAvailabilityLabel(emp.availability)}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 16 }}>
                <span className="action-link">View</span>
                <span className="action-link">Edit</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {stats && (
        <div className="summary-footer">
          <div className="summary-item">
            <span className="summary-label">Total employees</span>
            <span className="summary-value">{stats.total_employees}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Available</span>
            <span className="summary-value success">{stats.available}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Busy</span>
            <span className="summary-value warning">{stats.busy}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">On leave</span>
            <span className="summary-value">{stats.on_leave}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Avg tickets/person</span>
            <span className="summary-value">{stats.avg_tickets_per_person}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Team avg resolve</span>
            <span className="summary-value">{stats.team_avg_resolve_time}h</span>
          </div>
        </div>
      )}
    </>
  );
}
