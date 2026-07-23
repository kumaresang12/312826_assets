import { useState, useEffect } from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import { api } from '../../api-client';
import type { LeaveRequest } from '../../types';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';

export default function LeavePendingPage() {
  const { showToast } = useToast();
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<{ id: string; student: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => { fetchLeaves(); }, []);

  const fetchLeaves = async () => {
    setIsLoading(true);
    try {
      const response = await api.getLeaveRequests({ status: 'pending' });
      setLeaves(response.items || []);
    } catch (error) {
      console.error('Failed to fetch leave requests:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    setProcessingId(id);
    try {
      await api.approveLeave(id);
      showToast('success', 'Success', 'Leave request approved');
      fetchLeaves();
    } catch (error) {
      showToast('error', 'Error', 'Failed to approve leave');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectModal || !rejectReason.trim()) return;
    setProcessingId(rejectModal.id);
    try {
      await api.rejectLeave(rejectModal.id, { reason: rejectReason });
      showToast('success', 'Success', 'Leave request rejected');
      fetchLeaves();
      setRejectModal(null);
      setRejectReason('');
    } catch (error) {
      showToast('error', 'Error', 'Failed to reject leave');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div><h1 className="page-title">Pending Approvals</h1><p className="page-subtitle">{leaves.length} requests awaiting review</p></div>
      </div>
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {isLoading ? (
            <div className="loading-container"><LoadingSpinner /></div>
          ) : leaves.length > 0 ? (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr><th>Student</th><th>Type</th><th>From</th><th>To</th><th>Reason</th><th>Applied</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {leaves.map((leave) => (
                    <tr key={leave.id}>
                      <td>{leave.student_name || '-'}</td>
                      <td className="capitalize">{leave.leave_type}</td>
                      <td>{leave.start_date}</td>
                      <td>{leave.end_date}</td>
                      <td className="max-w-200 truncate">{leave.reason}</td>
                      <td>{new Date(leave.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="flex gap-2">
                          <button className="btn btn-success btn-sm" onClick={() => handleApprove(leave.id)} disabled={processingId === leave.id}>
                            <CheckCircle size={14} />Approve
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => setRejectModal({ id: leave.id, student: leave.student_name || '' })} disabled={processingId === leave.id}>
                            <XCircle size={14} />Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state"><p>No pending leave requests</p></div>
          )}
        </div>
      </div>
      <Modal isOpen={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject Leave Request">
        <p className="mb-4">Please provide a reason for rejecting the leave request{rejectModal?.student ? ` for ${rejectModal.student}` : ''}:</p>
        <textarea className="form-textarea" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3} placeholder="Enter rejection reason..." />
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={() => setRejectModal(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={handleReject} disabled={!rejectReason.trim()}>Reject</button>
        </div>
      </Modal>
    </div>
  );
}
