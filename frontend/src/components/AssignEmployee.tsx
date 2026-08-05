import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ChevronRight, 
  Search, 
  Clock, 
  User, 
  Calendar,
  MapPin,
  Server,
  AlertTriangle,
  Check,
  MessageSquare,
  UserPlus,
} from 'lucide-react';
import { 
  getRequest, 
  getRequestActivity, 
  getAvailableEmployees, 
  assignRequest,
  updateRequest,
  addNote,
} from '../api-client';
import type { 
  RequestWithDetails, 
  ActivityEntry, 
  Employee, 
  RequestStatus,
} from '../types';

export default function AssignEmployee() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [request, setRequest] = useState<RequestWithDetails | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [internalNote, setInternalNote] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<RequestStatus | ''>('');
  const [submitting, setSubmitting] = useState(false);
  
  // Current user (would come from auth context in real app)
  const currentUserId = 'current-user';
  
  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);
  
  const loadData = async () => {
    try {
      setLoading(true);
      const [requestData, activityData, employeesData] = await Promise.all([
        getRequest(id!),
        getRequestActivity(id!),
        getAvailableEmployees(),
      ]);
      setRequest(requestData);
      setActivity(activityData);
      setEmployees(employeesData);
      setSelectedStatus(requestData.status);
      if (requestData.assignee_id) {
        setSelectedEmployeeId(requestData.assignee_id);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      navigate('/requests');
    } finally {
      setLoading(false);
    }
  };
  
  const filteredEmployees = employees.filter(emp => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      emp.name.toLowerCase().includes(search) ||
      emp.role.toLowerCase().includes(search) ||
      emp.skills.some(skill => skill.toLowerCase().includes(search))
    );
  });
  
  const handleConfirmAssignment = async () => {
    if (!selectedEmployeeId || !request) return;
    
    try {
      setSubmitting(true);
      
      // Add note if provided
      if (internalNote.trim()) {
        await addNote(request.id, { content: internalNote }, currentUserId);
      }
      
      // Update status if changed
      if (selectedStatus && selectedStatus !== request.status) {
        await updateRequest(request.id, { status: selectedStatus }, currentUserId);
      }
      
      // Assign employee
      await assignRequest(request.id, { employee_id: selectedEmployeeId }, currentUserId);
      
      navigate('/requests');
    } catch (error) {
      console.error('Failed to assign:', error);
    } finally {
      setSubmitting(false);
    }
  };
  
  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case 'Critical': return 'badge-priority-critical';
      case 'High': return 'badge-priority-high';
      case 'Medium': return 'badge-priority-medium';
      case 'Low': return 'badge-priority-low';
      default: return '';
    }
  };
  
  const getStatusBadgeClass = (status: RequestStatus) => {
    switch (status) {
      case 'Open': return 'badge-status-open';
      case 'In Progress': return 'badge-status-in-progress';
      case 'Resolved': return 'badge-status-resolved';
      case 'Closed': return 'badge-status-closed';
      default: return '';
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
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };
  
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'created': return <MessageSquare size={16} />;
      case 'assigned': return <UserPlus size={16} />;
      case 'status_changed': return <Check size={16} />;
      default: return <MessageSquare size={16} />;
    }
  };
  
  if (loading) {
    return (
      <div className="loading-page">
        <div className="loading-spinner" />
      </div>
    );
  }
  
  if (!request) {
    return <div>Request not found</div>;
  }
  
  return (
    <div>
      {/* Breadcrumbs */}
      <nav className="breadcrumbs">
        <span className="breadcrumb-item">
          <Link to="/requests">Requests</Link>
        </span>
        <span className="breadcrumb-separator"><ChevronRight size={14} /></span>
        <span className="breadcrumb-item">
          <Link to={`/requests/${request.id}`}>#{request.ticket_id}</Link>
        </span>
        <span className="breadcrumb-separator"><ChevronRight size={14} /></span>
        <span className="breadcrumb-item active">Assign Employee</span>
      </nav>
      
      <div className="two-column-layout">
        {/* Main Column - Request Details */}
        <div className="main-column">
          <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="card-body">
              {/* Header */}
              <div className="request-detail-header">
                <div className="request-detail-title">
                  <div className="request-detail-id">#{request.ticket_id}</div>
                  <h2 className="request-detail-name">{request.title}</h2>
                </div>
                <div className="request-detail-badges">
                  <span className={`badge ${getPriorityBadgeClass(request.priority)}`}>
                    {request.priority}
                  </span>
                  <span className={`badge ${getStatusBadgeClass(request.status)}`}>
                    {request.status}
                  </span>
                </div>
              </div>
              
              {/* Meta Grid */}
              <div className="request-meta-grid">
                <div className="request-meta-item">
                  <div className="request-meta-label">
                    <User size={14} style={{ display: 'inline', marginRight: '4px' }} />
                    Reported by
                  </div>
                  <div className="request-meta-value">{request.reported_by_name}</div>
                </div>
                <div className="request-meta-item">
                  <div className="request-meta-label">
                    <Server size={14} style={{ display: 'inline', marginRight: '4px' }} />
                    Category
                  </div>
                  <div className="request-meta-value">{request.category}</div>
                </div>
                <div className="request-meta-item">
                  <div className="request-meta-label">
                    <Calendar size={14} style={{ display: 'inline', marginRight: '4px' }} />
                    Created
                  </div>
                  <div className="request-meta-value">{formatDate(request.created_at)}</div>
                </div>
                <div className="request-meta-item">
                  <div className="request-meta-label">
                    <Clock size={14} style={{ display: 'inline', marginRight: '4px' }} />
                    SLA Deadline
                  </div>
                  <div className="request-meta-value">{formatDate(request.sla_deadline)}</div>
                </div>
                {request.affected_service && (
                  <div className="request-meta-item">
                    <div className="request-meta-label">
                      <Server size={14} style={{ display: 'inline', marginRight: '4px' }} />
                      Affected Service
                    </div>
                    <div className="request-meta-value">{request.affected_service}</div>
                  </div>
                )}
                {request.location && (
                  <div className="request-meta-item">
                    <div className="request-meta-label">
                      <MapPin size={14} style={{ display: 'inline', marginRight: '4px' }} />
                      Location
                    </div>
                    <div className="request-meta-value">{request.location}</div>
                  </div>
                )}
              </div>
              
              {/* Description */}
              <div className="request-description">
                {request.description}
              </div>
            </div>
          </div>
          
          {/* Update Status & Notes */}
          <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="card-header">
              <h3 className="card-title">Update Status</h3>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-input form-select"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as RequestStatus)}
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
              
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Internal Note</label>
                <textarea
                  className="form-input form-textarea"
                  placeholder="Add a note visible only to your team..."
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          </div>
          
          {/* Activity Log */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Activity Log</h3>
            </div>
            <div className="activity-log">
              {activity.length === 0 ? (
                <p style={{ color: 'var(--text-tertiary)', textAlign: 'center', padding: 'var(--space-4)' }}>
                  No activity yet
                </p>
              ) : (
                activity.map(entry => (
                  <div key={entry.id} className="activity-item">
                    <div className="activity-icon">
                      {getActivityIcon(entry.activity_type)}
                    </div>
                    <div className="activity-content">
                      <div className="activity-description">
                        <strong>{entry.actor_name}</strong> {entry.description}
                      </div>
                      <div className="activity-time">{formatDate(entry.created_at)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        
        {/* Side Column - Employee Assignment */}
        <div className="side-column">
          <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="card-header">
              <h3 className="card-title">Assign Employee</h3>
            </div>
            <div className="card-body">
              {/* Search */}
              <div className="search-input-wrapper" style={{ marginBottom: 'var(--space-4)' }}>
                <Search />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search by name or skill..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              {/* Employee List */}
              <div className="employee-list">
                {filteredEmployees.length === 0 ? (
                  <p style={{ color: 'var(--text-tertiary)', textAlign: 'center', padding: 'var(--space-4)' }}>
                    No employees found
                  </p>
                ) : (
                  filteredEmployees.map(emp => (
                    <div 
                      key={emp.id} 
                      className={`employee-card ${selectedEmployeeId === emp.id ? 'assigned' : ''}`}
                      onClick={() => setSelectedEmployeeId(emp.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="employee-avatar">{getInitials(emp.name)}</div>
                      <div className="employee-info">
                        <div className="employee-name">{emp.name}</div>
                        <div className="employee-role">{emp.role} · {emp.department}</div>
                        <div className="employee-skills">
                          {emp.skills.slice(0, 3).map(skill => (
                            <span key={skill} className="skill-tag">{skill}</span>
                          ))}
                        </div>
                        <div className="employee-metrics">
                          <span>{emp.active_ticket_count} active tickets</span>
                          <span>Avg: {emp.average_resolve_time}h</span>
                        </div>
                      </div>
                      <div className="employee-actions">
                        <span className={`badge ${getAvailabilityBadgeClass(emp.availability)}`}>
                          {emp.availability}
                        </span>
                        {selectedEmployeeId === emp.id && (
                          <span className="badge badge-status-resolved">Assigned</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          
          {/* SLA Reminder */}
          <div className="sla-box" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="sla-box-title">
              <AlertTriangle size={18} />
              SLA Reminder
            </div>
            <div className="sla-box-content">
              <p><strong>Response:</strong> {formatDate(request.sla_response_deadline)}</p>
              <p><strong>Resolution:</strong> {formatDate(request.sla_deadline)}</p>
            </div>
          </div>
          
          {/* Actions */}
          <div className="flex gap-3">
            <Link to="/requests" className="btn btn-secondary" style={{ flex: 1 }}>
              Cancel
            </Link>
            <button 
              className="btn btn-primary" 
              style={{ flex: 1 }}
              onClick={handleConfirmAssignment}
              disabled={!selectedEmployeeId || submitting}
            >
              {submitting ? (
                <>
                  <span className="loading-spinner" style={{ width: '16px', height: '16px' }} />
                  Assigning...
                </>
              ) : (
                'Confirm assignment'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
