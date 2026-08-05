import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Eye, Edit, AlertTriangle } from 'lucide-react';
import type { Employee, EmployeeStats } from '../types';
import { getEmployees, getEmployeeWorkloadStats } from '../api-client';

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function getAvailabilityClass(status: string): string {
  switch (status) {
    case 'Available': return 'availability-available';
    case 'Busy': return 'availability-busy';
    case 'On Leave': return 'availability-on-leave';
    case 'Unavailable': return 'availability-unavailable';
    default: return '';
  }
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

interface EmployeeWithStats extends Employee {
  stats: EmployeeStats;
}

export default function EmployeeProfiles() {
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const employeesData = await getEmployees();
        
        // Load stats for each employee
        const employeesWithStats: EmployeeWithStats[] = await Promise.all(
          employeesData.map(async (emp) => {
            try {
              const stats = await getEmployeeWorkloadStats(emp.id);
              return { ...emp, stats };
            } catch (e) {
              return { 
                ...emp, 
                stats: { open_count: 0, in_progress_count: 0, resolved_count: 0, avg_resolve_time_hours: 0 }
              };
            }
          })
        );
        
        setEmployees(employeesWithStats);
      } catch (error) {
        console.error('Failed to load employees:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const filteredEmployees = useMemo(() => {
    if (!searchQuery) return employees;
    const query = searchQuery.toLowerCase();
    return employees.filter(emp =>
      emp.name.toLowerCase().includes(query) ||
      emp.email.toLowerCase().includes(query) ||
      emp.specialty.toLowerCase().includes(query) ||
      emp.skills.some(s => s.toLowerCase().includes(query))
    );
  }, [employees, searchQuery]);

  // Summary stats
  const totalEmployees = employees.length;
  const onLeaveCount = employees.filter(e => e.status === 'On Leave').length;
  const avgTicketsPerPerson = employees.length > 0 
    ? (employees.reduce((sum, e) => sum + e.stats.open_count + e.stats.in_progress_count, 0) / employees.length).toFixed(1)
    : '0';
  const teamAvgResolve = employees.length > 0
    ? (employees.reduce((sum, e) => sum + e.stats.avg_resolve_time_hours, 0) / employees.length).toFixed(1)
    : '0';

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="breadcrumb">
            <Link to="/">Home</Link>
            <span className="breadcrumb-separator">/</span>
            <span>Employees</span>
          </div>
          <h1 className="page-title">Employee Directory</h1>
        </div>
        <div className="page-header-right">
          <button className="btn btn-primary">
            <Plus size={18} />
            Add employee
          </button>
        </div>
      </div>

      <div className="page-content">
        <div className="card">
          {/* Search */}
          <div style={{ padding: 'var(--space-4) var(--space-5)', borderBottom: '1px solid var(--color-border-light)' }}>
            <div className="search-box" style={{ maxWidth: '400px' }}>
              <Search className="search-icon" />
              <input
                type="text"
                className="form-input"
                placeholder="Search employees…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ paddingLeft: 'var(--space-10)' }}
              />
            </div>
          </div>

          {/* Table */}
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Role / Skills</th>
                  <th>Active Tickets</th>
                  <th>Resolved (Month)</th>
                  <th>Avg Time</th>
                  <th>Availability</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map(emp => {
                  const activeTickets = emp.stats.open_count + emp.stats.in_progress_count;
                  const criticalCount = emp.stats.open_count; // Approximation
                  
                  return (
                    <tr key={emp.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                          <div className="employee-avatar" style={{ width: '40px', height: '40px' }}>
                            {getInitials(emp.name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{emp.name}</div>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
                              {emp.email}
                            </div>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
                              Joined {formatDate(emp.joined_at)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>
                          <div style={{ marginBottom: 'var(--space-2)' }}>
                            {emp.specialty} · {emp.level} {emp.role}
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)' }}>
                            {emp.skills.slice(0, 3).map(skill => (
                              <span key={skill} className="skill-tag">{skill}</span>
                            ))}
                            {emp.skills.length > 3 && (
                              <span className="skill-tag">+{emp.skills.length - 3}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <span style={{ fontWeight: 'var(--font-weight-semibold)' }}>
                            {emp.status === 'On Leave' ? '—' : activeTickets}
                          </span>
                          {criticalCount > 0 && emp.status !== 'On Leave' && (
                            <span style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: 'var(--space-1)',
                              fontSize: 'var(--font-size-xs)',
                              color: 'var(--color-error-600)'
                            }}>
                              <AlertTriangle size={12} />
                              {criticalCount} critical
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        {emp.status === 'On Leave' ? '—' : emp.stats.resolved_count}
                      </td>
                      <td>
                        {emp.status === 'On Leave' ? '—' : `${emp.stats.avg_resolve_time_hours}h`}
                      </td>
                      <td>
                        <div>
                          <span className={`badge ${getAvailabilityClass(emp.status)}`}>
                            {emp.status}
                          </span>
                          {emp.status === 'On Leave' && emp.leave_start && emp.leave_end && (
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginTop: 'var(--space-1)' }}>
                              {formatDate(emp.leave_start)} – {formatDate(emp.leave_end)}
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                          <button className="btn btn-ghost btn-sm">
                            <Eye size={16} />
                            View
                          </button>
                          <button className="btn btn-ghost btn-sm">
                            <Edit size={16} />
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Empty State */}
          {filteredEmployees.length === 0 && (
            <div className="empty-state">
              <Search className="empty-state-icon" />
              <h2 className="empty-state-title">No employees found</h2>
              <p className="empty-state-description">
                {searchQuery 
                  ? 'Try adjusting your search query' 
                  : 'No employees have been added yet'}
              </p>
              {searchQuery && (
                <button 
                  className="btn btn-secondary"
                  onClick={() => setSearchQuery('')}
                >
                  Clear search
                </button>
              )}
            </div>
          )}

          {/* Summary Footer */}
          <div className="summary-footer">
            <div className="summary-item">
              <span className="summary-label">Total employees:</span>
              <span className="summary-value">{totalEmployees}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">On leave:</span>
              <span className="summary-value">{onLeaveCount}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Avg tickets/person:</span>
              <span className="summary-value">{avgTicketsPerPerson}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Team avg resolve:</span>
              <span className="summary-value">{teamAvgResolve}h</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
