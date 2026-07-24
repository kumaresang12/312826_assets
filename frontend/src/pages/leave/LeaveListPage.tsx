import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Check, X } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { StatusBadge } from '../../components/ui/Badge';
import { Loading } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { TextArea } from '../../components/ui/TextArea';
import { leaveApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import { useAuth } from '../../contexts/AuthContext';
import type { LeaveApplication, ApiError } from '../../types';

export function LeaveListPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<LeaveApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [selectedApp, setSelectedApp] = useState<LeaveApplication | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null);
  const [remarks, setRemarks] = useState('');
  const [processing, setProcessing] = useState(false);
  const { showError, showSuccess } = useNotifications();

  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const data = await leaveApi.listApplications({
          status: filter || undefined,
        });
        setApplications(data.items);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load leave applications', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchApplications();
  }, [filter, showError]);

  const handleAction = async () => {
    if (!selectedApp || !actionType) return;
    setProcessing(true);
    try {
      if (actionType === 'approve') {
        await leaveApi.approveApplication(selectedApp.id, { remarks: remarks || undefined });
        showSuccess('Leave application approved');
      } else {
        await leaveApi.rejectApplication(selectedApp.id, { remarks });
        showSuccess('Leave application rejected');
      }
      setApplications(applications.map(a => 
        a.id === selectedApp.id 
          ? { ...a, status: actionType === 'approve' ? 'approved' : 'rejected' }
          : a
      ));
      setSelectedApp(null);
      setActionType(null);
      setRemarks('');
    } catch (err) {
      const error = err as ApiError;
      showError('Action failed', error.detail);
    } finally {
      setProcessing(false);
    }
  };

  const canApply = user?.role === 'student' || user?.role === 'teacher';
  const canReview = isAdmin || isTeacher;

  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilter(e.target.value);
  };

  return (
    <div>
      <PageHeader
        title="Leave Management"
        description="View and manage leave applications"
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Leave' }]}
        actions={
          canApply && (
            <Link to="/leave/apply">
              <Button>
                <Plus size={16} />
                Apply for Leave
              </Button>
            </Link>
          )
        }
      />

      <Card>
        <div className="filters-bar">
          <div className="filter-group">
            <Select
              options={[
                { value: '', label: 'All Status' },
                { value: 'pending', label: 'Pending' },
                { value: 'approved', label: 'Approved' },
                { value: 'rejected', label: 'Rejected' },
              ]}
              value={filter}
              onChange={handleFilterChange}
            />
          </div>
        </div>

        <CardBody>
          {loading ? (
            <Loading />
          ) : applications.length === 0 ? (
            <EmptyState
              title="No leave applications"
              description={canApply ? "You haven't applied for any leave yet" : "No applications to review"}
              action={canApply ? { label: 'Apply for Leave', onClick: () => window.location.href = '/leave/apply' } : undefined}
            />
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Applicant</th>
                    <th>Type</th>
                    <th>Duration</th>
                    <th>Days</th>
                    <th>Status</th>
                    <th>Applied On</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map(app => (
                    <tr key={app.id}>
                      <td>
                        <div>
                          <div style={{ fontWeight: 500 }}>{app.applicant_name}</div>
                          <div className="text-muted" style={{ fontSize: 'var(--font-size-xs)' }}>{app.applicant_role}</div>
                        </div>
                      </td>
                      <td style={{ textTransform: 'capitalize' }}>{app.leave_type}</td>
                      <td>{app.start_date} to {app.end_date}</td>
                      <td>{app.days_count}</td>
                      <td>
                        <StatusBadge status={app.status as 'pending' | 'approved' | 'rejected'}>
                          {app.status}
                        </StatusBadge>
                      </td>
                      <td>{new Date(app.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/leave/${app.id}`}>
                            <Button variant="ghost" size="sm" className="btn-icon">
                              <Eye size={16} />
                            </Button>
                          </Link>
                          {canReview && app.status === 'pending' && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="btn-icon"
                                onClick={() => {
                                  setSelectedApp(app);
                                  setActionType('approve');
                                }}
                              >
                                <Check size={16} style={{ color: 'var(--color-success-600)' }} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="btn-icon"
                                onClick={() => {
                                  setSelectedApp(app);
                                  setActionType('reject');
                                }}
                              >
                                <X size={16} style={{ color: 'var(--color-danger-600)' }} />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <Modal
        isOpen={!!actionType && !!selectedApp}
        onClose={() => {
          setSelectedApp(null);
          setActionType(null);
          setRemarks('');
        }}
        title={actionType === 'approve' ? 'Approve Leave' : 'Reject Leave'}
        footer={
          <>
            <Button variant="secondary" onClick={() => {
              setSelectedApp(null);
              setActionType(null);
              setRemarks('');
            }}>
              Cancel
            </Button>
            <Button
              variant={actionType === 'approve' ? 'success' : 'danger'}
              onClick={handleAction}
              loading={processing}
              disabled={actionType === 'reject' && !remarks}
            >
              {actionType === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </>
        }
      >
        <div>
          <p className="mb-4">
            {actionType === 'approve' 
              ? `Are you sure you want to approve ${selectedApp?.applicant_name}'s leave request?`
              : `Please provide a reason for rejecting ${selectedApp?.applicant_name}'s leave request.`
            }
          </p>
          <TextArea
            label={actionType === 'approve' ? 'Remarks (optional)' : 'Reason for rejection'}
            value={remarks}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setRemarks(e.target.value)}
            placeholder="Enter remarks..."
          />
        </div>
      </Modal>
    </div>
  );
}
