import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ChevronRight, Search, AlertTriangle, Check } from 'lucide-react';
import { getTicket, getEmployees, assignTicket } from '../api-client';
import type { Ticket, Employee, TicketPriority, EmployeeAvailability } from '../types';

function getPriorityBadgeClass(priority: TicketPriority): string {
  switch (priority) {
    case 'Critical':
      return 'badge-danger';
    case 'High':
      return 'badge-warning';
    case 'Medium':
      return 'badge-info';
    case 'Low':
      return 'badge-gray';
    default:
      return 'badge-gray';
  }
}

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

function formatDateTime(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleString('en-US', { 
    month: 'short', 
    day: 'numeric', 
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function getTimeRemaining(deadline: string | null): { text: string; isOverdue: boolean } {
  if (!deadline) return { text: '—', isOverdue: false };
  
  const now = new Date();
  const deadlineDate = new Date(deadline);
  const diffMs = deadlineDate.getTime() - now.getTime();
  
  if (diffMs < 0) {
    const hours = Math.abs(Math.floor(diffMs / (1000 * 60 * 60)));
    const minutes = Math.abs(Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60)));
    return { text: `${hours}h ${minutes}m overdue`, isOverdue: true };
  }
  
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return { text: `${hours}h ${minutes}m remaining`, isOverdue: false };
}

export default function AssignEmployee() {
  const navigate = useNavigate();
  const { ticketId } = useParams<{ ticketId: string }>();
  
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    loadData();
  }, [ticketId]);

  useEffect(() => {
    loadEmployees();
  }, [search]);

  async function loadData() {
    if (!ticketId) {
      navigate('/tickets');
      return;
    }
    
    setLoading(true);
    try {
      const [ticketData, employeesData] = await Promise.all([
        getTicket(ticketId),
        getEmployees(),
      ]);
      setTicket(ticketData);
      setEmployees(employeesData);
      if (ticketData.assignee_id) {
        setSelectedEmployee(ticketData.assignee_id);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  }

  async function loadEmployees() {
    try {
      const data = await getEmployees(search || undefined);
      setEmployees(data);
    } catch (error) {
      console.error('Failed to load employees:', error);
    }
  }

  async function handleAssign() {
    if (!ticketId || !selectedEmployee) return;
    
    setAssigning(true);
    try {
      await assignTicket(ticketId, selectedEmployee);
      navigate('/tickets');
    } catch (error) {
      console.error('Failed to assign ticket:', error);
    } finally {
      setAssigning(false);
    }
  }

  if (loading || !ticket) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
        <span className="loading-spinner"></span>
      </div>
    );
  }

  const slaTime = getTimeRemaining(ticket.sla_resolution_deadline);

  return (
    <div>
      <div className="breadcrumb">
        <Link to="/tickets">Tickets</Link>
        <span className="breadcrumb-separator"><ChevronRight size={14} /></span>
        <span className="breadcrumb-current">{ticket.ticket_number} — Assign Employee</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
        {/* Left Panel - Ticket Details */}
        <div>
          <div className="card">
            <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <span style={{ fontWeight: 600, color: 'var(--color-gray-500)' }}>{ticket.ticket_number}</span>
              <span className={`badge ${getPriorityBadgeClass(ticket.priority)}`}>{ticket.priority}</span>
              <span className="badge badge-info">{ticket.status}</span>
            </div>
            <div className="card-body">
              <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, marginBottom: 'var(--space-4)' }}>
                {ticket.title}
              </h2>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                <div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', marginBottom: 'var(--space-1)' }}>
                    Reporter
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)' }}>{ticket.reporter}</div>
                </div>
                <div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', marginBottom: 'var(--space-1)' }}>
                    Category
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)' }}>{ticket.category}</div>
                </div>
                <div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', marginBottom: 'var(--space-1)' }}>
                    Created
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)' }}>{formatDateTime(ticket.created_at)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', marginBottom: 'var(--space-1)' }}>
                    Location
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)' }}>{ticket.location || '—'}</div>
                </div>
              </div>

              {ticket.affected_services.length > 0 && (
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', marginBottom: 'var(--space-1)' }}>
                    Affected Services
                  </div>
                  <div className="skill-tags">
                    {ticket.affected_services.map((service) => (
                      <span key={service} className="skill-tag">{service}</span>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ marginBottom: 'var(--space-4)' }}>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', marginBottom: 'var(--space-1)' }}>
                  Description
                </div>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-700)', lineHeight: 1.6 }}>
                  {ticket.description}
                </p>
              </div>

              {/* SLA Reminder */}
              {ticket.priority === 'Critical' && (
                <div style={{ 
                  backgroundColor: slaTime.isOverdue ? 'var(--color-danger-light)' : 'var(--color-warning-light)',
                  borderRadius: 'var(--radius-md)',
                  padding: 'var(--space-3)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-3)'
                }}>
                  <AlertTriangle size={20} color={slaTime.isOverdue ? 'var(--color-danger)' : 'var(--color-warning)'} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)', color: slaTime.isOverdue ? 'var(--color-danger)' : 'var(--color-warning-dark)' }}>
                      SLA {slaTime.isOverdue ? 'Breached' : 'Warning'}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)' }}>
                      Resolution deadline: {slaTime.text}
                    </div>
                  </div>
                </div>
              )}

              {/* Activity Timeline */}
              <div style={{ marginTop: 'var(--space-6)' }}>
                <h4 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, marginBottom: 'var(--space-3)' }}>
                  Activity
                </h4>
                <div style={{ borderLeft: '2px solid var(--color-gray-200)', paddingLeft: 'var(--space-4)' }}>
                  {ticket.activities.map((activity) => (
                    <div key={activity.id} style={{ marginBottom: 'var(--space-3)', position: 'relative' }}>
                      <div 
                        style={{ 
                          position: 'absolute',
                          left: '-22px',
                          top: '2px',
                          width: '10px',
                          height: '10px',
                          borderRadius: 'var(--radius-full)',
                          backgroundColor: 'var(--color-gray-300)'
                        }} 
                      />
                      <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 500 }}>{activity.action}</div>
                      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                        {activity.actor} • {formatDateTime(activity.timestamp)}
                      </div>
                      {activity.details && (
                        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)', marginTop: 'var(--space-1)' }}>
                          {activity.details}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Employee Selection */}
        <div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Select Employee</h3>
            </div>
            <div className="card-body" style={{ padding: 'var(--space-4)' }}>
              <div className="search-input-wrapper" style={{ marginBottom: 'var(--space-4)' }}>
                <Search />
                <input
                  type="text"
                  className="form-input search-input"
                  placeholder="Search by name or skill…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', maxHeight: '400px', overflowY: 'auto' }}>
                {employees.map((employee) => {
                  const isSelected = selectedEmployee === employee.id;
                  const isCurrentAssignee = ticket.assignee_id === employee.id;
                  const canAssign = employee.availability === 'Available' || employee.availability === 'Busy';

                  return (
                    <div
                      key={employee.id}
                      onClick={() => canAssign && setSelectedEmployee(employee.id)}
                      style={{
                        padding: 'var(--space-3)',
                        borderRadius: 'var(--radius-lg)',
                        border: `2px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-gray-200)'}`,
                        backgroundColor: isSelected ? 'var(--color-primary-50)' : 'var(--color-white)',
                        cursor: canAssign ? 'pointer' : 'not-allowed',
                        opacity: canAssign ? 1 : 0.6,
                        transition: 'all var(--transition-fast)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
                        <div
                          className="avatar avatar-md"
                          style={{ backgroundColor: employee.avatar_color }}
                        >
                          {employee.initials}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                            <span style={{ fontWeight: 600 }}>{employee.name}</span>
                            {isCurrentAssignee && (
                              <span className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                                <Check size={10} /> Assigned
                              </span>
                            )}
                          </div>
                          <div className="skill-tags" style={{ marginTop: 'var(--space-1)' }}>
                            {employee.skills.slice(0, 3).map((skill) => (
                              <span key={skill} className="skill-tag">{skill}</span>
                            ))}
                          </div>
                          <div style={{ display: 'flex', gap: 'var(--space-4)', marginTop: 'var(--space-2)', fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                            <span>{employee.active_tickets} active tickets</span>
                            <span>Avg. {employee.avg_resolve_time}h</span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--space-2)' }}>
                          <span className={`badge ${getAvailabilityBadgeClass(employee.availability)}`}>
                            {employee.availability}
                          </span>
                          {employee.availability === 'On leave' && employee.leave_return_date && (
                            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                              Returns {new Date(employee.leave_return_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={!selectedEmployee || assigning}
              onClick={handleAssign}
            >
              {assigning ? 'Assigning...' : 'Confirm assignment'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/tickets')}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
