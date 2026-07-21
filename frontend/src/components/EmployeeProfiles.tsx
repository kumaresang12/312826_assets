import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { getEmployees } from '../api-client';
import type { EmployeeListResponse } from '../types';

function EmployeeProfiles() {
  const [data, setData] = useState<EmployeeListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadEmployees();
  }, [search]);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      const response = await getEmployees(search || undefined);
      setData(response);
    } catch (error) {
      console.error('Failed to load employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAvatarColor = (_name: string, index: number) => {
    const colors = ['avatar-1', 'avatar-2', 'avatar-3', 'avatar-4', 'avatar-5'];
    return colors[index % colors.length];
  };

  const getInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getSkillColor = (skill: string) => {
    const colors: Record<string, string> = {
      'Linux/Unix': 'skill-tag-purple',
      'Networking': 'skill-tag-purple',
      'AWS': 'skill-tag-purple',
      'Cisco/VPN': 'skill-tag-green',
      'Firewalls': 'skill-tag-green',
      'Windows': 'skill-tag-pink',
      'Office365': 'skill-tag-pink',
      'Printers': 'skill-tag-gray',
      'Servers': 'skill-tag-gray',
      'Docker': 'skill-tag-orange',
      'Kubernetes': 'skill-tag-orange',
      'CI/CD': 'skill-tag-orange',
    };
    return colors[skill] || 'skill-tag-gray';
  };

  const formatJoinDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return 'Joined ' + date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  return (
    <>
      <header className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Employees</h1>
        </div>
        <div className="page-header-right">
          <div className="search-box">
            <Search size={14} />
            <input 
              type="text" 
              placeholder="Search employees…" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="btn btn-primary">
            + Add employee
          </button>
        </div>
      </header>

      <div className="page-content" style={{ paddingBottom: '100px' }}>
        <div className="table-container" style={{ marginLeft: '-24px', marginRight: '-24px', marginTop: '-16px' }}>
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
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted" style={{ padding: '40px' }}>
                    Loading...
                  </td>
                </tr>
              ) : data?.employees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted" style={{ padding: '40px' }}>
                    No employees found
                  </td>
                </tr>
              ) : (
                data?.employees.map((emp, index) => (
                  <tr key={emp.id} style={{ height: '64px' }}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className={`avatar avatar-lg ${getAvatarColor(emp.name, index)}`}>
                          {getInitials(emp.name)}
                        </div>
                        <div>
                          <div className="font-bold" style={{ 
                            color: emp.availability === 'On leave' ? 'var(--color-text-light)' : 'var(--color-text-primary)',
                            fontSize: 'var(--font-size-lg)'
                          }}>
                            {emp.name}
                          </div>
                          <div style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-light)' }}>
                            {emp.email}
                          </div>
                          <div style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-light)' }}>
                            {emp.availability === 'On leave' && emp.leave_start && emp.leave_end ? (
                              `On leave: ${new Date(emp.leave_start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}–${new Date(emp.leave_end).getDate()}`
                            ) : (
                              formatJoinDate(emp.join_date)
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ 
                        fontSize: 'var(--font-size-base)', 
                        color: emp.availability === 'On leave' ? 'var(--color-text-light)' : 'var(--color-text-secondary)',
                        marginBottom: 'var(--spacing-1)'
                      }}>
                        {emp.role} · {emp.specialization}
                      </div>
                      <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                        {emp.skills.map(skill => (
                          <span 
                            key={skill} 
                            className={`skill-tag ${emp.availability === 'On leave' ? 'skill-tag-gray' : getSkillColor(skill)}`}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div style={{ 
                        fontSize: 'var(--font-size-4xl)', 
                        fontWeight: 'var(--font-weight-bold)',
                        color: emp.availability === 'On leave' ? '#D1D5DB' : 'var(--color-text-primary)'
                      }}>
                        {emp.active_tickets}
                      </div>
                      {emp.critical_tickets > 0 && (
                        <div style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-light)' }}>
                          {emp.critical_tickets} critical
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ 
                        fontSize: 'var(--font-size-4xl)', 
                        fontWeight: 'var(--font-weight-bold)',
                        color: emp.availability === 'On leave' ? '#D1D5DB' : 'var(--color-sla-ok)'
                      }}>
                        {emp.resolved_this_month}
                      </div>
                      <div style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-light)' }}>
                        this month
                      </div>
                    </td>
                    <td>
                      <div style={{ 
                        fontSize: 'var(--font-size-4xl)', 
                        fontWeight: 'var(--font-weight-bold)',
                        color: emp.availability === 'On leave' ? '#D1D5DB' : 'var(--color-text-primary)'
                      }}>
                        {emp.avg_resolve_time}h
                      </div>
                      {emp.availability !== 'On leave' && (
                        <div style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-light)' }}>
                          avg resolve
                        </div>
                      )}
                    </td>
                    <td>
                      <span className={`badge badge-${emp.availability === 'On leave' ? 'on-leave' : emp.availability === 'Busy' ? 'busy' : 'available'}`}>
                        {emp.availability}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <button className="link" style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                          View
                        </button>
                        <button className="link link-muted" style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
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

      {/* Summary Footer */}
      <div className="summary-footer" style={{ position: 'fixed', bottom: 0, left: 'var(--sidebar-width)', right: 0 }}>
        <div className="summary-item">
          <span className="summary-label">Total employees</span>
          <span className="summary-value">{data?.total || 0}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Available</span>
          <span className="summary-value success">{data?.available_count || 0}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Busy</span>
          <span className="summary-value warning">{data?.busy_count || 0}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">On leave</span>
          <span className="summary-value" style={{ color: 'var(--color-text-muted)' }}>{data?.on_leave_count || 0}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Avg tickets/person</span>
          <span className="summary-value primary">{data?.avg_tickets_per_person || 0}</span>
        </div>
        <div className="summary-item" style={{ borderRight: 'none' }}>
          <span className="summary-label">Team avg resolve</span>
          <span className="summary-value">{data?.team_avg_resolve_time || 0}h</span>
        </div>
      </div>
    </>
  );
}

export default EmployeeProfiles;
