import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Search, UserPlus, Clock, Calendar, Tag, MessageSquare, CheckCircle, AlertTriangle, Lock } from 'lucide-react';
import type { Ticket, Employee, Activity, TicketStatus, EmployeeStats } from '../types';
import { 
  getTicket, 
  getAvailableEmployees, 
  getTicketActivity, 
  assignTicket, 
  updateTicket,
  addInternalNote,
  getEmployeeWorkloadStats
} from '../api-client';

function getStatusClass(status: TicketStatus): string {
  switch (status) {
    case 'Open': return 'status-open';
    case 'In Progress': return 'status-in-progress';
    case 'Resolved': return 'status-resolved';
    case 'Closed': return 'status-closed';
    default: return '';
  }
}

function getPriorityClass(priority: string): string {
  switch (priority.toLowerCase()) {
    case 'critical': return 'priority-critical';
    case 'high': return 'priority-high';
    case 'medium': return 'priority-medium';
    case 'low': return 'priority-low';
    default: return 'badge-gray';
  }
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
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) return `${diffDays}d ago`;
  if (diffHours > 0) return `${diffHours}h ago`;
  if (diffMins > 0) return `${diffMins}m ago`;
  return 'Just now';
}

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function getActivityIcon(type: string): React.ReactNode {
  switch (type) {
    case 'assignment': return <UserPlus size={16} />;
    case 'status_change': return <Tag size={16} />;
    case 'comment': return <MessageSquare size={16} />;
    case 'note': return <Lock size={16} />;
    case 'created': return <CheckCircle size={16} />;
    default: return <MessageSquare size={16} />;
  }
}

const STATUS_OPTIONS: TicketStatus[] = ['Open', 'In Progress', 'Resolved', 'Closed'];

// Current user mock - in real app would come from auth
const CURRENT_USER = { id: 'admin-user', name: 'Anna Smith' };

export default function AssignEmployee() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const navigate = useNavigate();
  
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [employeeStats, setEmployeeStats] = useState<Record<string, EmployeeStats>>({});
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);

  const [employeeSearch, setEmployeeSearch] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [internalNote, setInternalNote] = useState('');
  const [overrideDate, setOverrideDate] = useState('');

  useEffect(() => {
    if (!ticketId) return;
    
    async function loadData() {
      try {
        const [ticketData, employeesData, activitiesData] = await Promise.all([
          getTicket(ticketId!),
          getAvailableEmployees(),
          getTicketActivity(ticketId!),
        ]);
        
        setTicket(ticketData);
        setEmployees(employeesData);
        setActivities(activitiesData);
        
        if (ticketData.assignee_id) {
          setSelectedEmployee(ticketData.assignee_id);
        }

        // Load stats for each employee
        const stats: Record<string, EmployeeStats> = {};
        for (const emp of employeesData) {
          try {
            stats[emp.id] = await getEmployeeWorkloadStats(emp.id);
          } catch (e) {
            stats[emp.id] = { open_count: 0, in_progress_count: 0, resolved_count: 0, avg_resolve_time_hours: 0 };
          }
        }
        setEmployeeStats(stats);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [ticketId]);

  const filteredEmployees = employees.filter(emp => {
    if (!employeeSearch) return true;
    const query = employeeSearch.toLowerCase();
    return (
      emp.name.toLowerCase().includes(query) ||
      emp.skills.some(s => s.toLowerCase().includes(query))
    );
  });

  async function handleStatusChange(newStatus: TicketStatus) {
    if (!ticket || !ticketId) return;
    
    try {
      const updated = await updateTicket(ticketId, { status: newStatus }, CURRENT_USER.id, CURRENT_USER.name);
      setTicket(updated);
      
      // Refresh activities
      const newActivities = await getTicketActivity(ticketId);
      setActivities(newActivities);
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  }

  async function handleAddNote() {
    if (!ticket || !ticketId || !internalNote.trim()) return;
    
    try {
      await addInternalNote(ticketId, internalNote, CURRENT_USER.id, CURRENT_USER.name);
      setInternalNote('');
      
      // Refresh activities
      const newActivities = await getTicketActivity(ticketId);
      setActivities(newActivities);
    } catch (error) {
      console.error('Failed to add note:', error);
    }
  }

  async function handleConfirmAssignment() {
    if (!ticket || !ticketId || !selectedEmployee) return;
    
    setAssigning(true);
    try {
      const slaOverride = overrideDate ? new Date(overrideDate).toISOString() : undefined;
      const updated = await assignTicket(
        ticketId,
        { employee_id: selectedEmployee, sla_override_at: slaOverride },
        CURRENT_USER.id,
        CURRENT_USER.name
      );
      setTicket(updated);
      
      // Refresh activities
      const newActivities = await getTicketActivity(ticketId);
      setActivities(newActivities);
    } catch (error) {
      console.error('Failed to assign ticket:', error);
    } finally {
      setAssigning(false);
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="page-content">
        <div className="empty-state">
          <AlertTriangle className="empty-state-icon" />
          <h2 className="empty-state-title">Ticket not found</h2>
          <p className="empty-state-description">The requested ticket could not be found.</p>
          <Link to="/requests" className="btn btn-primary">Back to Requests</Link>
        </div>
      </div>
    );
  }

  const slaDeadline = new Date(ticket.sla_override_at || ticket.sla_resolution_at);
  const responseDeadline = new Date(ticket.sla_response_at);
  const isOverdue = new Date() > slaDeadline && ticket.status !== 'Resolved' && ticket.status !== 'Closed';

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="breadcrumb">
            <Link to="/">Home</Link>
            <span className="breadcrumb-separator">/</span>
            <Link to="/requests">Requests</Link>
            <span className="breadcrumb-separator">/</span>
            <span>{ticket.ticket_id}</span>
          </div>
          <h1 className="page-title">Assign Employee</h1>
        </div>
        <div className="page-header-right">
          <button className="btn btn-secondary" onClick={() => navigate('/requests')}>
            Cancel
          </button>
          <button 
            className="btn btn-primary" 
            onClick={handleConfirmAssignment}
            disabled={!selectedEmployee || assigning}
          >
            {assigning ? 'Assigning...' : 'Confirm assignment'}
          </button>
        </div>
      </div>

      <div className="page-content">
        <div className="two-column-layout">
          {/* Main Column - Ticket Details */}
          <div className="main-column">
            <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
              <div className="card-body">
                {/* Ticket Header */}
                <div className="ticket-header">
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
                      <span className="ticket-id">{ticket.ticket_id}</span>
                      <span className={`badge ${getPriorityClass(ticket.priority_name)}`}>
                        {ticket.priority_name}
                      </span>
                      <span className={`status-badge ${getStatusClass(ticket.status)}`}>
                        {ticket.status}
                      </span>
                    </div>
                    <h2 className="ticket-title">{ticket.title}</h2>
                  </div>
                </div>

                {/* Ticket Meta */}
                <div className="ticket-meta" style={{ marginTop: 'var(--space-4)' }}>
                  <div className="ticket-meta-item">
                    <span className="ticket-meta-label">Reported by</span>
                    <span className="ticket-meta-value">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <div className="user-avatar" style={{ width: '24px', height: '24px', fontSize: 'var(--font-size-xs)' }}>
                          {getInitials(ticket.reporter_name)}
                        </div>
                        {ticket.reporter_name}
                      </div>
                    </span>
                  </div>
                  <div className="ticket-meta-item">
                    <span className="ticket-meta-label">Category</span>
                    <span className="ticket-meta-value">{ticket.category_name}</span>
                  </div>
                  <div className="ticket-meta-item">
                    <span className="ticket-meta-label">Created</span>
                    <span className="ticket-meta-value">{formatDate(ticket.created_at)}</span>
                  </div>
                  <div className="ticket-meta-item">
                    <span className="ticket-meta-label">SLA Deadline</span>
                    <span className="ticket-meta-value" style={{ color: isOverdue ? 'var(--color-error-600)' : undefined }}>
                      {formatDate(ticket.sla_resolution_at)}
                      {isOverdue && ' (Overdue)'}
                    </span>
                  </div>
                  {ticket.affected_service && (
                    <div className="ticket-meta-item">
                      <span className="ticket-meta-label">Affected Service</span>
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

                {/* Description */}
                <div style={{ marginTop: 'var(--space-4)' }}>
                  <h3 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--space-2)' }}>
                    Description
                  </h3>
                  <p style={{ color: 'var(--color-text-secondary)', lineHeight: 'var(--line-height-relaxed)' }}>
                    {ticket.description}
                  </p>
                </div>

                {/* Status Update */}
                <div style={{ marginTop: 'var(--space-4)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--color-border-light)' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                    <div>
                      <label className="form-label">Update status</label>
                      <select
                        className="form-select"
                        value={ticket.status}
                        onChange={e => handleStatusChange(e.target.value as TicketStatus)}
                      >
                        {STATUS_OPTIONS.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Internal Note */}
                <div style={{ marginTop: 'var(--space-4)' }}>
                  <label className="form-label">Internal note</label>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <textarea
                      className="form-textarea"
                      placeholder="Add a note visible only to the team…"
                      value={internalNote}
                      onChange={e => setInternalNote(e.target.value)}
                      rows={2}
                      style={{ flex: 1, minHeight: '60px' }}
                    />
                    <button 
                      className="btn btn-secondary"
                      onClick={handleAddNote}
                      disabled={!internalNote.trim()}
                      style={{ alignSelf: 'flex-end' }}
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Activity Feed */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Activity</h3>
              </div>
              <div className="card-body">
                <div className="activity-feed">
                  {activities.map(activity => (
                    <div key={activity.id} className="activity-item">
                      <div className={`activity-icon ${activity.type}`}>
                        {getActivityIcon(activity.type)}
                      </div>
                      <div className="activity-content">
                        <div className="activity-header">
                          <span className="activity-actor">{activity.actor_name}</span>
                          <span className="activity-time">{formatTimeAgo(activity.created_at)}</span>
                          {activity.is_internal && (
                            <span className="activity-internal">
                              <Lock size={12} /> Internal
                            </span>
                          )}
                        </div>
                        <div className="activity-message">{activity.content}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Side Column - Employee Assignment */}
          <div className="side-column">
            {/* SLA Reminder */}
            <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
              <div className="card-header">
                <h3 className="card-title">SLA Reminder</h3>
              </div>
              <div className="card-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                      <Clock size={16} />
                      Response deadline
                    </span>
                    <span style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-sm)' }}>
                      {formatDate(responseDeadline.toISOString())}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                      <Calendar size={16} />
                      Resolution deadline
                    </span>
                    <span style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-sm)', color: isOverdue ? 'var(--color-error-600)' : undefined }}>
                      {formatDate(slaDeadline.toISOString())}
                    </span>
                  </div>
                </div>

                <div style={{ marginTop: 'var(--space-4)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--color-border-light)' }}>
                  <label className="form-label">Override due date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={overrideDate}
                    onChange={e => setOverrideDate(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Employee Search */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Select Employee</h3>
              </div>
              <div className="card-body" style={{ padding: 'var(--space-4)' }}>
                <div className="search-box" style={{ marginBottom: 'var(--space-4)' }}>
                  <Search className="search-icon" />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Search by name or skill…"
                    value={employeeSearch}
                    onChange={e => setEmployeeSearch(e.target.value)}
                    style={{ paddingLeft: 'var(--space-10)' }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', maxHeight: '400px', overflowY: 'auto' }}>
                  {filteredEmployees.map(emp => {
                    const stats = employeeStats[emp.id] || { open_count: 0, in_progress_count: 0, resolved_count: 0, avg_resolve_time_hours: 0 };
                    const isAssigned = ticket.assignee_id === emp.id;
                    const isSelected = selectedEmployee === emp.id;
                    const isUnavailable = emp.status === 'On Leave' || emp.status === 'Unavailable';
                    
                    return (
                      <div
                        key={emp.id}
                        className="employee-card"
                        style={{
                          cursor: isUnavailable ? 'not-allowed' : 'pointer',
                          opacity: isUnavailable ? 0.6 : 1,
                          border: isSelected ? '2px solid var(--color-primary-500)' : '1px solid var(--color-border)',
                        }}
                        onClick={() => !isUnavailable && setSelectedEmployee(emp.id)}
                      >
                        <div className="employee-card-header">
                          <div className="employee-avatar">
                            {getInitials(emp.name)}
                          </div>
                          <div className="employee-card-info">
                            <div className="employee-name">{emp.name}</div>
                            <div className="employee-role">
                              {emp.specialty} · {emp.level} {emp.role}
                            </div>
                          </div>
                          <span className={`badge ${getAvailabilityClass(emp.status)}`} style={{ fontSize: 'var(--font-size-xs)' }}>
                            {emp.status}
                          </span>
                        </div>
                        
                        <div style={{ display: 'flex', gap: 'var(--space-4)', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-3)' }}>
                          <span>{stats.open_count + stats.in_progress_count} active tickets</span>
                          <span>Avg {stats.avg_resolve_time_hours}h</span>
                        </div>

                        {isUnavailable && emp.leave_end && (
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginBottom: 'var(--space-2)' }}>
                            On leave until {new Date(emp.leave_end).toLocaleDateString()}
                          </div>
                        )}

                        <button
                          className={`btn ${isAssigned ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                          style={{ width: '100%' }}
                          disabled={isUnavailable}
                          onClick={e => {
                            e.stopPropagation();
                            if (!isUnavailable) setSelectedEmployee(emp.id);
                          }}
                        >
                          {isAssigned ? '✓ Assigned' : 'Assign'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
