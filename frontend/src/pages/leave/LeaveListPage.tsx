import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api } from '../../api-client';
import type { LeaveRequest } from '../../types';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge, { getStatusBadgeVariant } from '../../components/common/Badge';

export default function LeaveListPage() {
  const { user } = useAuth();
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => { fetchLeaves(); }, [statusFilter]);

  const fetchLeaves = async () => {
    setIsLoading(true);
    try {
      const params: { status?: string; student_id?: string } = {};
      if (statusFilter) params.status = statusFilter;
      if (user?.role === 'student') params.student_id = user.student_id;
      const response = await api.getLeaveRequests(params);
      setLeaves(response.items || []);
    } catch (error) {
      console.error('Failed to fetch leave requests:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const canApply = user?.role === 'student' || user?.role === 'parent';

  return (
    <div className="page-container">
      <div className="page-header">
        <div><h1 className="page-title">Leave Requests</h1><p className="page-subtitle">{canApply ? 'Manage your leave applications' : 'View all leave requests'}</p></div>
        {canApply && <Link to="/leave/apply" className="btn btn-primary"><Plus size={16} />Apply Leave</Link>}
      </div>
      <div className="card mb-4">
        <div className="card-body">
          <div className="filters-row">
            <div className="filter-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {isLoading ? (
            <div className="loading-container"><LoadingSpinner /></div>
          ) : leaves.length > 0 ? (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Type</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Applied</th>
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((leave) => (
                    <tr key={leave.id}>
                      <td>{leave.student_name || '-'}</td>
                      <td className="capitalize">{leave.leave_type}</td>
                      <td>{leave.start_date}</td>
                      <td>{leave.end_date}</td>
                      <td className="max-w-200 truncate">{leave.reason}</td>
                      <td><Badge variant={getStatusBadgeVariant(leave.status)}>{leave.status}</Badge></td>
                      <td>{new Date(leave.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state"><p>No leave requests found</p></div>
          )}
        </div>
      </div>
    </div>
  );
}
