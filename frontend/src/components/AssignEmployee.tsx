import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  getTicket, 
  getTicketActivity, 
  getEmployees, 
  updateTicketStatus, 
  assignTicket,
  addTicketNote 
} from '../api-client';
import type { 
  TicketWithDetails, 
  ActivityLog, 
  EmployeeWithStats, 
  TicketStatus 
} from '../types';

function AssignEmployee() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [ticket, setTicket] = useState<TicketWithDetails | null>(null);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<TicketStatus>('Open');
  const [internalNote, setInternalNote] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    
    Promise.all([
      getTicket(id),
      getTicketActivity(id),
      getEmployees()
    ]).then(([ticketData, activityData, employeesData]) => {
      setTicket(ticketData);
      setActivity(activityData);
      setEmployees(employeesData);
      setSelectedEmployeeId(ticketData.assignee_id);
      setNewStatus(ticketData.status);
      setLoading(false);
    }).catch(console.error);
  }, [id]);

  const filteredEmployees = employees.filter(emp => {
    if (!employeeSearch) return true;
    const search = employeeSearch.toLowerCase();
    return emp.full_name.toLowerCase().includes(search) ||
           emp.skills.some(s => s.toLowerCase().includes(search));
  });

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.toLocaleString('en-US', { month: 'short' });
    const day = date.getDate();
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = date.getHours() >= 12 ? 'PM' : 'AM';
    return `${month} ${day}, ${year} ${hours}:${minutes} ${ampm}`;
  };

  const formatActivityTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.toLocaleString('en-US', { month: 'short' });
    const day = date.getDate();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = date.getHours() >= 12 ? 'PM' : 'AM';
    return `${month} ${day}, ${hours}:${minutes} ${ampm}`;
  };

  const getActivityText = (log: ActivityLog) => {
    switch (log.action_type) {
      case 'Created':
        return `Ticket ${log.new_value} created`;
      case 'Assigned':
        return `${log.user_name} assigned ticket to ${log.new_value}`;
      case 'Status Changed':
        return `Status changed to ${log.new_value}`;
      case 'Note Added':
        return `${log.user_name} added: "${log.note}"`;
      default:
        return log.action_type;
    }
  };

  const getSLARemaining = () => {
    if (!ticket) return null;
    const now = new Date();
    const due = new Date(ticket.sla_resolution_due);
    const diffMs = due.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    
    if (diffHours < 0) {
      return `${Math.abs(diffHours)} hours overdue`;
    }
    return `${diffHours} hours remaining`;
  };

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

  const handleConfirm = async () => {
    if (!id || !ticket) return;
    
    setSubmitting(true);
    try {
      // Update status if changed
      if (newStatus !== ticket.status) {
        await updateTicketStatus(id, newStatus);
      }
      
      // Update assignee if changed
      if (selectedEmployeeId !== ticket.assignee_id) {
        await assignTicket(id, selectedEmployeeId);
      }
      
      // Add internal note if provided
      if (internalNote.trim()) {
        await addTicketNote(id, { note: internalNote, is_internal: true });
      }
      
      navigate('/requests');
    } catch (error) {
      console.error('Failed to update ticket:', error);
      setSubmitting(false);
    }
  };

  if (loading || !ticket) {
    return <div className="p-4">Loading...</div>;
  }

  return (
    <>
      <header className="page-header">
        <div className="page-breadcrumb">
          <Link to="/requests">Requests</Link>
          <span> / </span>
          <strong>{ticket.ticket_number} — Assign Employee</strong>
        </div>
      </header>

      <div className="assign-layout">
        <div className="ticket-detail-panel">
          <div className="ticket-header">
            <span className="ticket-number">{ticket.ticket_number}</span>
            <span className={`badge badge-${ticket.priority.toLowerCase()}`}>{ticket.priority}</span>
            <span className={`badge badge-${ticket.status.toLowerCase().replace(' ', '-')}`}>{ticket.status}</span>
          </div>

          <h2 style={{ fontSize: '18px', color: 'var(--color-gray-900)', marginBottom: 'var(--space-4)' }}>
            {ticket.title}
          </h2>

          <div className="ticket-info-grid">
            <div className="ticket-info-item">
              <span className="ticket-info-label">Reported by</span>
              <span className="ticket-info-value">{ticket.reporter_name}</span>
            </div>
            <div className="ticket-info-item">
              <span className="ticket-info-label">Category</span>
              <span className="ticket-info-value">{ticket.category_name}</span>
            </div>
            <div className="ticket-info-item">
              <span className="ticket-info-label">Created</span>
              <span className="ticket-info-value">{formatDate(ticket.created_at)}</span>
            </div>
            <div className="ticket-info-item">
              <span className="ticket-info-label">SLA deadline</span>
              <span className="ticket-info-value">{formatDate(ticket.sla_resolution_due)}</span>
            </div>
            {ticket.affected_service && (
              <div className="ticket-info-item">
                <span className="ticket-info-label">Affected service</span>
                <span className="ticket-info-value">{ticket.affected_service}</span>
              </div>
            )}
            {ticket.location && (
              <div className="ticket-info-item">
                <span className="ticket-info-label">Location</span>
                <span className="ticket-info-value">{ticket.location}</span>
              </div>
            )}
          </div>

          <div style={{ marginBottom: 'var(--space-4)' }}>
            <h3 className="section-title">Description</h3>
            <p className="ticket-description">{ticket.description}</p>
          </div>

          <div className="form-row" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="form-group">
              <label className="form-label">Update status</label>
              <select 
                className="form-select"
                value={newStatus}
                onChange={e => setNewStatus(e.target.value as TicketStatus)}
              >
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
            <label className="form-label">Internal note</label>
            <textarea
              className="form-textarea"
              placeholder="Add a note visible only to the team…"
              value={internalNote}
              onChange={e => setInternalNote(e.target.value)}
              style={{ minHeight: '80px' }}
            />
          </div>

          <div>
            <h3 className="section-title">Activity</h3>
            <div className="activity-list">
              {activity.map(log => (
                <div key={log.id} className="activity-item">
                  <span className="activity-text">{getActivityText(log)}</span>
                  <span className="activity-time">{formatActivityTime(log.created_at)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="employee-panel">
          <div className="employee-panel-header">
            <h3 className="employee-panel-title">Assign Employee</h3>
            <div className="search-input" style={{ width: '100%' }}>
              <input
                type="text"
                placeholder="🔍 Search by name or skill…"
                value={employeeSearch}
                onChange={e => setEmployeeSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="employee-list">
            {filteredEmployees.map(emp => (
              <div 
                key={emp.id}
                className={`employee-card ${selectedEmployeeId === emp.id ? 'selected' : ''}`}
                onClick={() => {
                  if (emp.availability_status !== 'On Leave' && emp.availability_status !== 'Unavailable') {
                    setSelectedEmployeeId(emp.id);
                  }
                }}
              >
                <div className={`assignee-avatar ${getAvatarClass(emp.employee_code)}`} style={{ width: '32px', height: '32px', fontSize: '11px' }}>
                  {emp.employee_code}
                </div>
                <div className="employee-info">
                  <div className="employee-name">{emp.full_name}</div>
                  <div className="employee-role">{emp.department} · {emp.role}</div>
                  <div className="employee-stats">
                    {emp.availability_status === 'On Leave' 
                      ? `On leave until ${emp.leave_end_date ? new Date(emp.leave_end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'TBD'}`
                      : `${emp.active_tickets} active tickets · Avg resolve: ${emp.avg_resolve_time_hours}h`
                    }
                  </div>
                </div>
                <div className="employee-action">
                  <span className={`availability-badge ${getAvailabilityClass(emp.availability_status)}`}>
                    {emp.availability_status}
                  </span>
                  {selectedEmployeeId === emp.id ? (
                    <span style={{ color: 'var(--color-primary)', fontSize: '12px' }}>✓ Assigned</span>
                  ) : emp.availability_status === 'On Leave' || emp.availability_status === 'Unavailable' ? (
                    <span style={{ color: 'var(--color-gray-400)', fontSize: '12px' }}>Unavailable</span>
                  ) : (
                    <button 
                      className="btn btn-sm btn-outline"
                      onClick={e => {
                        e.stopPropagation();
                        setSelectedEmployeeId(emp.id);
                      }}
                    >
                      Assign
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="employee-panel-footer">
            <div className="sla-reminder">
              This is a {ticket.priority} ticket. Response required by{' '}
              {new Date(ticket.sla_response_due).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} today.
              <br />
              Resolution deadline: {formatDate(ticket.sla_resolution_due)} — {getSLARemaining()}.
            </div>

            <div className="form-group" style={{ marginBottom: 'var(--space-3)' }}>
              <label className="form-label">Override due date (optional)</label>
              <input
                type="datetime-local"
                className="form-input"
                defaultValue={new Date(ticket.sla_resolution_due).toISOString().slice(0, 16)}
              />
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
              <Link to="/requests" className="btn btn-secondary" style={{ flex: 1 }}>
                Cancel
              </Link>
              <button 
                className="btn btn-primary" 
                style={{ flex: 1 }}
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
