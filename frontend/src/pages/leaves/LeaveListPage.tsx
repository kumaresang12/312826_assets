import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Check, X, Eye } from 'lucide-react';
import { apiClient } from '../../api-client';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import type { Leave } from '../../types';

export default function LeaveListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [approving, setApproving] = useState<string | null>(null);

  const canApprove = user?.role === 'admin' || user?.role === 'teacher';
  const canApply = user?.role === 'student' || user?.role === 'parent';

  useEffect(() => {
    const fetchLeaves = async () => {
      setLoading(true);
      try {
        const data = await apiClient.getLeaves({
          status: statusFilter || undefined,
        });
        setLeaves(data);
      } catch (err) {
        console.error('Failed to fetch leaves:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaves();
  }, [statusFilter]);

  const handleApprove = async (id: string) => {
    setApproving(id);
    try {
      await apiClient.approveLeave(id, { remarks: 'Approved' });
      setLeaves(leaves.map(l => l.id === id ? { ...l, status: 'approved' } : l));
    } catch (err) {
      console.error('Failed to approve leave:', err);
    } finally {
      setApproving(null);
    }
  };

  const handleReject = async (id: string) => {
    setApproving(id);
    try {
      await apiClient.rejectLeave(id, { remarks: 'Rejected' });
      setLeaves(leaves.map(l => l.id === id ? { ...l, status: 'rejected' } : l));
    } catch (err) {
      console.error('Failed to reject leave:', err);
    } finally {
      setApproving(null);
    }
  };

  const columns = [
    { key: 'student_name', label: 'Student', sortable: true },
    {
      key: 'type',
      label: 'Type',
      render: (leave: Leave) => (
        <Badge variant="default">
          {leave.type.charAt(0).toUpperCase() + leave.type.slice(1)}
        </Badge>
      ),
    },
    { key: 'start_date', label: 'Start Date' },
    { key: 'end_date', label: 'End Date' },
    { key: 'reason', label: 'Reason' },
    {
      key: 'status',
      label: 'Status',
      render: (leave: Leave) => (
        <Badge variant={
          leave.status === 'approved' ? 'success' :
          leave.status === 'rejected' ? 'danger' : 'warning'
        }>
          {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (leave: Leave) => (
        <div className="table-actions">
          {canApprove && leave.status === 'pending' && (
            <>
              <Button
                variant="ghost"
                size="sm"
                icon={<Check size={16} />}
                onClick={() => handleApprove(leave.id)}
                loading={approving === leave.id}
                title="Approve"
              />
              <Button
                variant="ghost"
                size="sm"
                icon={<X size={16} />}
                onClick={() => handleReject(leave.id)}
                loading={approving === leave.id}
                title="Reject"
              />
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon={<Eye size={16} />}
            onClick={() => navigate(`/leaves/${leave.id}`)}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Leave Requests"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Leaves' },
        ]}
        actions={
          canApply && (
            <Link to="/leaves/apply">
              <Button icon={<Plus size={16} />}>Apply for Leave</Button>
            </Link>
          )
        }
      />

      <div className="table-container">
        <div className="table-toolbar">
          <div className="table-filters">
            <Select
              options={[
                { value: '', label: 'All Status' },
                { value: 'pending', label: 'Pending' },
                { value: 'approved', label: 'Approved' },
                { value: 'rejected', label: 'Rejected' },
              ]}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ width: 150 }}
            />
          </div>
        </div>

        <Table
          columns={columns}
          data={leaves}
          keyExtractor={(l) => l.id}
          loading={loading}
          emptyMessage="No leave requests found"
        />
      </div>
    </>
  );
}
