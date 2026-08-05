import { useState, useEffect } from 'react';
import { Search, Plus, Eye, Pencil, AlertCircle } from 'lucide-react';
import { getEmployees } from '../api-client';
import type { EmployeeListResponse, Employee } from '../types';

export default function EmployeeProfiles() {
  const [data, setData] = useState<EmployeeListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(10);
  
  useEffect(() => {
    loadEmployees();
  }, [searchTerm, currentPage]);
  
  const loadEmployees = async () => {
    try {
      setLoading(true);
      const result = await getEmployees({
        q: searchTerm || undefined,
        page: currentPage,
        limit,
      });
      setData(result);
    } catch (error) {
      console.error('Failed to load employees:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const getAvailabilityBadgeClass = (availability: string) => {
    switch (availability) {
      case 'Available': return 'badge-availability-available';
      case 'Busy': return 'badge-availability-busy';
      case 'On leave': return 'badge-availability-on-leave';
      case 'Unavailable': return 'badge-availability-unavailable';
      default: return '';
    }
  };
  
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };
  
  const totalPages = Math.ceil((data?.total || 0) / limit);
  
  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Employee Profiles</h1>
            <p className="page-subtitle">Manage team members and their assignments</p>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary">
              <Plus size={16} />
              Add employee
            </button>
          </div>
        </div>
      </div>
      
      {/* Search */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <div className="card-body" style={{ padding: 'var(--space-4)' }}>
          <div className="search-input-wrapper">
            <Search />
            <input
              type="text"
              className="search-input"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>
      </div>
      
      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="loading-page">
            <div className="loading-spinner" />
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Role / Skills</th>
                    <th>Active Tickets</th>
                    <th>Resolved</th>
                    <th>Avg Time</th>
                    <th>Availability</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.items.length === 0 ? (
                    <tr>
                      <td colSpan={7}>
                        <div className="empty-state">
                          <p className="empty-state-description">No employees found</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    data?.items.map((employee: Employee) => (
                      <tr key={employee.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="sidebar-user-avatar" style={{ width: '40px', height: '40px', fontSize: 'var(--font-size-sm)' }}>
                              {getInitials(employee.name)}
                            </div>
                            <div>
                              <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                                {employee.name}
                              </div>
                              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                                {employee.email}
                              </div>
                              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                                Joined {formatDate(employee.joined_at)}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ marginBottom: 'var(--space-1)' }}>
                            <span style={{ fontWeight: 'var(--font-weight-medium)' }}>
                              {employee.role}
                            </span>
                          </div>
                          <div className="flex" style={{ flexWrap: 'wrap', gap: '4px' }}>
                            {employee.skills.slice(0, 3).map(skill => (
                              <span key={skill} className="skill-tag">{skill}</span>
                            ))}
                            {employee.skills.length > 3 && (
                              <span className="skill-tag">+{employee.skills.length - 3}</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <span style={{ fontWeight: 'var(--font-weight-semibold)' }}>
                              {employee.active_ticket_count}
                            </span>
                            {employee.active_ticket_count >= 5 && (
                              <AlertCircle size={14} style={{ color: 'var(--color-warning-500)' }} />
                            )}
                          </div>
                        </td>
                        <td>
                          <span style={{ fontWeight: 'var(--font-weight-medium)' }}>
                            {employee.resolved_ticket_count}
                          </span>
                          <span style={{ color: 'var(--text-tertiary)', marginLeft: '4px', fontSize: 'var(--font-size-xs)' }}>
                            this month
                          </span>
                        </td>
                        <td>
                          {employee.average_resolve_time > 0 ? (
                            <span>{employee.average_resolve_time}h</span>
                          ) : (
                            <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                          )}
                        </td>
                        <td>
                          <div>
                            <span className={`badge ${getAvailabilityBadgeClass(employee.availability)}`}>
                              {employee.availability}
                            </span>
                            {employee.availability === 'On leave' && employee.leave_end_date && (
                              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginTop: '4px' }}>
                                Until {formatDate(employee.leave_end_date)}
                              </div>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="flex gap-2">
                            <button className="btn btn-ghost btn-sm">
                              <Eye size={14} />
                              View
                            </button>
                            <button className="btn btn-ghost btn-sm">
                              <Pencil size={14} />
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
            
            <div className="table-footer">
              <div>
                <span style={{ marginRight: 'var(--space-4)' }}>
                  Total: {data?.stats.total_employees || 0} employees
                </span>
                <span style={{ marginRight: 'var(--space-4)' }}>
                  On leave: {data?.stats.on_leave || 0}
                </span>
                <span style={{ marginRight: 'var(--space-4)' }}>
                  Avg tickets/person: {data?.stats.avg_tickets_per_person || 0}
                </span>
                <span>
                  Team avg resolve: {data?.stats.team_avg_resolve_time || 0}h
                </span>
              </div>
              
              {totalPages > 1 && (
                <div className="pagination">
                  <button 
                    className="pagination-btn"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => p - 1)}
                  >
                    ‹
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ))}
                  <button 
                    className="pagination-btn"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(p => p + 1)}
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
