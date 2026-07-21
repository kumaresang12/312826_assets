import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getTicket, getAvailableEmployees, assignTicket, updateTicket, addTicketNote } from '../api-client';
import type { TicketWithDetails, EmployeeWithStats, TicketStatus } from '../types';

function AssignEmployee() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const navigate = useNavigate();
  
  const [ticket, setTicket] = useState<TicketWithDetails | null>(null);
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [status, setStatus] = useState<TicketStatus>('Open');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ticketId) {
      loadData();
    }
  }, [ticketId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [ticketData, employeesData] = await Promise.all([
        getTicket(ticketId!),
        getAvailableEmployees()
      ]);
      setTicket(ticketData);
      setEmployees(employeesData);
      setSelectedEmployee(ticketData.assignee_id);
      setStatus(ticketData.status);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredEmployees = employees.filter(emp => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      emp.name.toLowerCase().includes(searchLower) ||
      emp.specialization.toLowerCase().includes(searchLower) ||
      emp.skills.some(skill => skill.toLowerCase().includes(searchLower))
    );
  });

  const handleConfirm = async () => {
    if (!ticket || !ticketId) return;
    
    try {
      setSubmitting(true);
      
      // Update status if changed
      if (status !== ticket.status) {
        await updateTicket(ticketId, { status });
      }
      
      // Assign employee if selected and different
      if (selectedEmployee && selectedEmployee !== ticket.assignee_id) {
        await assignTicket(ticketId, selectedEmployee);
      }
      
      // Add note if provided
      if (note.trim()) {
        await addTicketNote(ticketId, { content: note });
      }
      
      navigate('/requests');
    } catch (error) {
      console.error('Failed to update ticket:', error);
      alert('Failed to update ticket. Please try again.');
    } finally {
      setSubmitting(false);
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

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      month: 'short', day: 'numeric', year: 'numeric'
    }) + ' ' + date.toLocaleTimeString('en-US', { 
      hour: '2-digit', minute: '2-digit', hour12: true 
    });
  };

  const getActivityIcon = (actionType: string) => {
    const iconClasses: Record<string, string> = {
      'Assigned': 'activity-icon assigned',
      'Accepted': 'activity-icon accepted',
      'Comment': 'activity-icon comment',
      'Status Change': 'activity-icon status',
      'Note': 'activity-icon comment',
      'Created': 'activity-icon status',
    };
    return iconClasses[actionType] || 'activity-icon';
  };

  if (loading) {
    return (
      <div className="page-content">
        <div className="text-center text-muted" style={{ padding: '40px' }}>Loading...</div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="page-content">
        <div className="text-center text-muted" style={{ padding: '40px' }}>Ticket not found</div>
      </div>
    );
  }

  return (
    <>
      <header className="page-header">
        <div className="page-header-left">
          <div className="breadcrumb">
            <Link to="/requests" className="breadcrumb-item link">Requests</Link>
            <span className="breadcrumb-item">/</span>
            <span className="breadcrumb-item current">{ticket.ticket_number} — Assign Employee</span>
          </div>
        </div>
      </header>

      <div className="page-content">
        <div className="two-panel">
          {/* Left Panel - Ticket Details */}
          <div className={`panel ${ticket.priority === 'Critical' ? 'panel-critical-border' : ''}`}>
            <div className="panel-body">
              {/* Ticket Header */}
              <div className="flex items-center gap-3 mb-3">
                <span className="link" style={{ fontSize: 'var(--font-size-base)' }}>{ticket.ticket_number}</span>
                <span className={`badge badge-${ticket.priority.toLowerCase()}`}>{ticket.priority}</span>
                <span className={`badge badge-${ticket.status === 'In Progress' ? 'in-progress' : ticket.status.toLowerCase()}`}>{ticket.status}</span>
              </div>
              
              <h2 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--spacing-4)' }}>
                {ticket.title}
              </h2>

              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 'var(--spacing-3)' }}>
                <div className="ticket-meta-grid">
                  <div className="ticket-meta-item">
                    <span className="ticket-meta-label">Reported by</span>
                    <span className="ticket-meta-value">{ticket.reporter_name}</span>
                  </div>
                  <div className="ticket-meta-item">
                    <span className="ticket-meta-label">Category</span>
                    <span className="ticket-meta-value">{ticket.category}</span>
                  </div>
                  <div className="ticket-meta-item">
                    <span className="ticket-meta-label">Created</span>
                    <span className="ticket-meta-value">{formatDate(ticket.created_at)}</span>
                  </div>
                  <div className="ticket-meta-item">
                    <span className="ticket-meta-label">SLA deadline</span>
                    <span className={`ticket-meta-value ${ticket.sla_status === 'Breached' ? 'danger' : ''}`}>
                      {formatDate(ticket.sla_resolution_deadline)}
                    </span>
                  </div>
                  {ticket.affected_service && (
                    <div className="ticket-meta-item">
                      <span className="ticket-meta-label">Affected service</span>
                      <span className="ticket-meta-value">{ticket.affected_service}</span>
                    </div>
                  )}
                  {ticket.location && (
                    <div className="ticket-meta-item">
                      <span className="ticket-meta-label">Location</span>
                      <span className="ticket-meta-value">{ticket.location}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 'var(--spacing-3)', marginTop: 'var(--spacing-3)' }}>
                <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-2)' }}>
                  Description
                </div>
                <p style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-muted)', lineHeight: '1.6' }}>
                  {ticket.description}
                </p>
              </div>

              {/* Update Status */}
              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 'var(--spacing-3)', marginTop: 'var(--spacing-3)' }}>
                <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-2)' }}>
                  Update status
                </div>
                <select 
                  className="input select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TicketStatus)}
                  style={{ maxWidth: '240px' }}
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              {/* Internal Note */}
              <div style={{ marginTop: 'var(--spacing-3)' }}>
                <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-2)' }}>
                  Internal note
                </div>
                <textarea 
                  className="input textarea"
                  placeholder="Add a note visible only to the team…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  style={{ minHeight: '80px' }}
                />
              </div>

              {/* Activity Log */}
              <div style={{ marginTop: 'var(--spacing-3)' }}>
                <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-2)' }}>
                  Activity
                </div>
                <div className="activity-log">
                  {ticket.activities.map((activity, index) => (
                    <div key={activity.id || index} className="activity-item">
                      <div className={getActivityIcon(activity.action_type)} />
                      <div className="activity-content">
                        <div className="activity-text">{activity.details}</div>
                        <div className="activity-time">{formatDate(activity.created_at)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - Employee Assignment */}
          <div className="panel">
            <div className="panel-header" style={{ borderBottom: '1px solid var(--color-border)' }}>
              <h3 className="panel-title">Assign Employee</h3>
            </div>

            <div className="panel-body">
              {/* Search */}
              <div style={{ marginBottom: 'var(--spacing-3)' }}>
                <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-2)' }}>
                  Search employee
                </div>
                <div className="search-box" style={{ background: 'var(--color-surface-secondary)', width: '100%' }}>
                  <Search size={14} />
                  <input 
                    type="text"
                    placeholder="Search by name or skill…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              {/* Employee List */}
              <div className="flex flex-col gap-2">
                {filteredEmployees.map((emp, index) => (
                  <div 
                    key={emp.id}
                    className={`employee-card ${selectedEmployee === emp.id ? 'selected' : ''} ${emp.availability === 'On leave' ? 'disabled' : ''}`}
                    onClick={() => emp.availability !== 'On leave' && setSelectedEmployee(emp.id)}
                    style={{ cursor: emp.availability === 'On leave' ? 'not-allowed' : 'pointer' }}
                  >
                    <div className={`avatar avatar-xl ${getAvatarColor(emp.name, index)}`}>
                      {getInitials(emp.name)}
                    </div>
                    <div className="employee-info">
                      <div className="employee-name" style={{ color: emp.availability === 'On leave' ? 'var(--color-text-muted)' : undefined }}>
                        {emp.name}
                      </div>
                      <div className="employee-role">
                        {emp.specialization} · {emp.role}
                      </div>
                      <div className="employee-stats">
                        {emp.availability === 'On leave' ? (
                          `On leave until ${emp.leave_end ? new Date(emp.leave_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A'}`
                        ) : (
                          `${emp.active_tickets} active tickets · Avg resolve: ${emp.avg_resolve_time}h`
                        )}
                      </div>
                    </div>
                    <div className="employee-actions">
                      {selectedEmployee === emp.id ? (
                        <span className="btn btn-primary btn-sm">✓ Assigned</span>
                      ) : emp.availability === 'On leave' ? (
                        <span className="btn btn-secondary btn-sm" style={{ background: 'var(--color-surface-secondary)', border: 'none', color: 'var(--color-text-light)' }}>
                          Unavailable
                        </span>
                      ) : (
                        <span className="btn btn-secondary btn-sm">Assign</span>
                      )}
                      <span className={`badge badge-${emp.availability === 'On leave' ? 'on-leave' : emp.availability.toLowerCase()}`}>
                        {emp.availability}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* SLA Reminder */}
              {ticket.priority === 'Critical' && (
                <div className="alert alert-warning" style={{ marginTop: 'var(--spacing-4)' }}>
                  <div style={{ fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--spacing-1)' }}>
                    SLA reminder
                  </div>
                  <div>This is a Critical ticket. Response required by {formatDate(ticket.sla_response_deadline)}.</div>
                  <div>Resolution deadline: {formatDate(ticket.sla_resolution_deadline)}</div>
                </div>
              )}

              {/* Override Due Date */}
              <div style={{ marginTop: 'var(--spacing-3)' }}>
                <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-2)' }}>
                  Override due date <span style={{ color: 'var(--color-text-light)' }}>(optional)</span>
                </div>
                <input 
                  type="datetime-local"
                  className="input"
                  style={{ maxWidth: '260px' }}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="panel-footer">
              <Link to="/requests" className="btn btn-secondary">
                Cancel
              </Link>
              <button 
                className="btn btn-primary" 
                onClick={handleConfirm}
                disabled={submitting}
              >
                {submitting ? 'Saving...' : 'Confirm assignment'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default AssignEmployee;
