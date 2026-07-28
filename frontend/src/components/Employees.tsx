import { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import { getEmployees } from '../api-client';
import type { EmployeeWithMetrics } from '../types';
import { ROLE_LABELS } from '../types';

function Employees() {
  const [employees, setEmployees] = useState<EmployeeWithMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadEmployees();
  }, [searchQuery]);

  const loadEmployees = async () => {
    try {
      const data = await getEmployees(searchQuery || undefined);
      setEmployees(data);
    } catch (error) {
      console.error('Failed to load employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string): string => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getAvatarColor = (name: string): string => {
    const colors = ['avatar-purple', 'avatar-green', 'avatar-pink', 'avatar-blue'];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const formatJoinDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return `Joined ${date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
  };

  const formatLeaveDate = (start: string | null, end: string | null): string => {
    if (!start || !end) return '';
    const startDate = new Date(start);
    const endDate = new Date(end);
    return `On leave: ${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}–${endDate.getDate()}`;
  };

  // Calculate stats
  const stats = {
    total: employees.length,
    available: employees.filter(e => e.availability === 'available').length,
    busy: employees.filter(e => e.availability === 'busy').length,
    onLeave: employees.filter(e => e.availability === 'on_leave').length,
    avgTickets: employees.length > 0
      ? (employees.reduce((sum, e) => sum + e.active_tickets, 0) / employees.length).toFixed(1)
      : '0',
    avgResolve: employees.length > 0
      ? (employees.reduce((sum, e) => sum + e.avg_resolve_time_hours, 0) / employees.length).toFixed(1) + 'h'
      : '0h',
  };

  if (loading) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">Employees</h1>
        </header>
        <div style={{ padding: 'var(--spacing-2xl)', color: 'var(--color-text-muted)' }}>
          Loading...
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
            <Search className="icon-sm" style={{ color: 'var(--color-text-light)' }} />
            <input
              type="text"
              placeholder="🔍 Search employees…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button className="btn btn-primary">
            <Plus className="icon-sm" />
            Add employee
          </button>
        </div>
      </header>

      {/* Table */}
      <div className="table-container">
        <div
          className="table-header employees-table-grid"
          style={{ gridTemplateColumns: '2fr 1.5fr 0.8fr 0.8fr 0.8fr 0.8fr 0.6fr' }}
        >
          <div className="table-header-cell">EMPLOYEE</div>
          <div className="table-header-cell">ROLE / SKILLS</div>
          <div className="table-header-cell">ACTIVE TICKETS</div>
          <div className="table-header-cell">RESOLVED</div>
          <div className="table-header-cell">AVG TIME</div>
          <div className="table-header-cell">AVAILABILITY</div>
          <div className="table-header-cell">ACTIONS</div>
        </div>

        {employees.map((emp) => {
          const isOnLeave = emp.availability === 'on_leave';

          return (
            <div
              key={emp.id}
              className="table-row"
              style={{
                gridTemplateColumns: '2fr 1.5fr 0.8fr 0.8fr 0.8fr 0.8fr 0.6fr',
                opacity: isOnLeave ? 0.7 : 1,
              }}
            >
              {/* Employee info */}
              <div className="table-cell">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
                  <div
                    className={`avatar ${getAvatarColor(emp.name)}`}
                    style={{ width: '36px', height: '36px', fontSize: '11px' }}
                  >
                    {getInitials(emp.name)}
                  </div>
                  <div className="employee-detail">
                    <div style={{ fontWeight: 'var(--font-weight-bold)', color: isOnLeave ? 'var(--color-text-light)' : 'var(--color-text)' }}>
                      {emp.name}
                    </div>
                    <div className="employee-email">{emp.email}</div>
                    <div className="employee-joined">
                      {isOnLeave ? formatLeaveDate(emp.leave_start, emp.leave_end) : formatJoinDate(emp.join_date)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Role / Skills */}
              <div className="table-cell">
                <div style={{ color: isOnLeave ? 'var(--color-text-light)' : 'var(--color-text-secondary)' }}>
                  {ROLE_LABELS[emp.role].replace(' Engineer', '')} · {emp.specialization}
                </div>
                <div className="skill-tags" style={{ marginTop: 'var(--spacing-xs)' }}>
                  {emp.skills.map(skill => (
                    <span
                      key={skill}
                      className="skill-tag"
                      style={{
                        background: isOnLeave ? 'var(--color-border-light)' : 'var(--color-primary-bg)',
                        color: isOnLeave ? 'var(--color-text-light)' : 'var(--color-resolved-text)',
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Active tickets */}
              <div className="table-cell">
                <div className="stat-with-sub">
                  <span
                    style={{
                      fontSize: 'var(--font-size-4xl)',
                      fontWeight: 'var(--font-weight-bold)',
                      color: isOnLeave ? 'var(--color-border)' : 'var(--color-text)',
                    }}
                  >
                    {emp.active_tickets}
                  </span>
                  {!isOnLeave && emp.critical_tickets > 0 && (
                    <span className="stat-sub stat-critical">{emp.critical_tickets} critical</span>
                  )}
                </div>
              </div>

              {/* Resolved */}
              <div className="table-cell">
                <div className="stat-with-sub">
                  <span
                    style={{
                      fontSize: 'var(--font-size-4xl)',
                      fontWeight: 'var(--font-weight-bold)',
                      color: isOnLeave ? 'var(--color-border)' : 'var(--color-open)',
                    }}
                  >
                    {emp.resolved_this_month}
                  </span>
                  <span className="stat-sub">this month</span>
                </div>
              </div>

              {/* Avg time */}
              <div className="table-cell">
                <div className="stat-with-sub">
                  <span
                    style={{
                      fontSize: 'var(--font-size-4xl)',
                      fontWeight: 'var(--font-weight-bold)',
                      color: isOnLeave ? 'var(--color-border)' : 'var(--color-text)',
                    }}
                  >
                    {emp.avg_resolve_time_hours}h
                  </span>
                  <span className="stat-sub">avg resolve</span>
                </div>
              </div>

              {/* Availability */}
              <div className="table-cell">
                <span
                  className={`status-badge ${emp.availability === 'available' ? 'available' :
                      emp.availability === 'busy' ? 'busy' : 'on-leave'
                    }`}
                >
                  {emp.availability === 'available' ? 'Available' :
                    emp.availability === 'busy' ? 'Busy' : 'On leave'}
                </span>
              </div>

              {/* Actions */}
              <div className="table-cell">
                <div className="action-links">
                  <span className="action-link">View</span>
                  <span className="action-link" style={{ color: 'var(--color-text-secondary)' }}>Edit</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer stats */}
      <div className="table-footer">
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">Total employees</span>
          <span className="table-footer-stat-value">{stats.total}</span>
        </div>
        <div className="table-footer-divider" />
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">Available</span>
          <span className="table-footer-stat-value" style={{ color: 'var(--color-open-text)' }}>{stats.available}</span>
        </div>
        <div className="table-footer-divider" />
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">Busy</span>
          <span className="table-footer-stat-value" style={{ color: 'var(--color-high-text)' }}>{stats.busy}</span>
        </div>
        <div className="table-footer-divider" />
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">On leave</span>
          <span className="table-footer-stat-value" style={{ color: 'var(--color-text-muted)' }}>{stats.onLeave}</span>
        </div>
        <div className="table-footer-divider" />
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">Avg tickets/person</span>
          <span className="table-footer-stat-value primary">{stats.avgTickets}</span>
        </div>
        <div className="table-footer-divider" />
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">Team avg resolve</span>
          <span className="table-footer-stat-value">{stats.avgResolve}</span>
        </div>
      </div>
    </>
  );
}

export default Employees;
