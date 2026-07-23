import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Eye, Check, X } from 'lucide-react';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { Badge } from '../../components/Badge';
import { getLeaves, approveLeave, rejectLeave } from '../../api-client';
import { Leave } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

const PAGE_SIZE = 20;

export function LeaveListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  async function loadData() {
    setIsLoading(true);
    try {
      const data = await getLeaves({
        status: statusFilter || undefined,
      });
      setLeaves(data);
    } catch (error) {
      showNotification('Failed to load leaves', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  const handleApprove = async (id: string) => {
    try {
      await approveLeave(id, { remarks: 'Approved' });
      showNotification('Leave approved successfully', 'success');
      loadData();
    } catch (error) {
      showNotification('Failed to approve leave', 'error');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await rejectLeave(id, { remarks: 'Rejected' });
      showNotification('Leave rejected successfully', 'success');
      loadData();
    } catch (error) {
      showNotification('Failed to reject leave', 'error');
    }
  };

  const totalPages = Math.ceil(leaves.length / PAGE_SIZE);
  const paginatedLeaves = leaves.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const getStatusVariant = (status: string): 'success' | 'error' | 'warning' => {
    switch (status) {
      case 'approved':
        return 'success';
      case 'rejected':
        return 'error';
      default:
        return 'warning';
    }
  };

  const canManageLeaves = user?.role === 'admin' || user?.role === 'teacher';
  const canApplyLeave = user?.role === 'student' || user?.role === 'parent';

  const columns = [
    {
      key: 'student_name',
      label: 'Student',
      sortable: true,
    },
    {
      key: 'type',
      label: 'Type',
      render: (leave: Leave) => (
        <span style={{ textTransform: 'capitalize' }}>{leave.type}</span>
      ),
    },
    {
      key: 'start_date',
      label: 'Start Date',
      sortable: true,
      render: (leave: Leave) => new Date(leave.start_date).toLocaleDateString(),
    },
    {
      key: 'end_date',
      label: 'End Date',
      render: (leave: Leave) => new Date(leave.end_date).toLocaleDateString(),
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (leave: Leave) => (
        <span
          style={{
            maxWidth: 200,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            display: 'block',
          }}
        >
          {leave.reason}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (leave: Leave) => (
        <Badge variant={getStatusVariant(leave.status)} style={{ textTransform: 'capitalize' }}>
          {leave.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '140px',
      render: (leave: Leave) => (
        <div className="flex gap-2">
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => navigate(`/leaves/${leave.id}`)}
            title="View"
          >
            <Eye size={16} />
          </button>
          {canManageLeaves && leave.status === 'pending' && (
            <>
              <button
                className="btn btn-ghost btn-icon btn-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleApprove(leave.id);
                }}
                title="Approve"
                style={{ color: 'var(--color-success-600)' }}
              >
                <Check size={16} />
              </button>
              <button
                className="btn btn-ghost btn-icon btn-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleReject(leave.id);
                }}
                title="Reject"
                style={{ color: 'var(--color-error-600)' }}
              >
                <X size={16} />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Leave Requests</h1>
          <p className="page-subtitle">
            {canManageLeaves ? 'Manage student leave requests' : 'View and apply for leaves'}
          </p>
        </div>
        {canApplyLeave && (
          <Link to="/leaves/apply" className="btn btn-primary">
            <Plus size={16} />
            Apply for Leave
          </Link>
        )}
      </div>

      <div className="card">
        <div className="card-body">
          <div className="filters-row">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <DataTable
            columns={columns}
            data={paginatedLeaves}
            keyField="id"
            isLoading={isLoading}
            emptyMessage="No leave requests found"
            onRowClick={(leave) => navigate(`/leaves/${leave.id}`)}
          />

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={leaves.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>
    </div>
  );
}
