import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Modal } from '../components/common/Modal';
import { PageLoading } from '../components/common/LoadingSpinner';
import { EmptyState } from '../components/common/EmptyState';
import { LeaveCard } from '../components/leaves/LeaveCard';
import { LeaveForm } from '../components/leaves/LeaveForm';
import { leavesApi, studentsApi } from '../api-client';
import type { Leave, LeaveCreate, LeaveStatus, Student } from '../types';

export function LeavesListPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRemarkModal, setShowRemarkModal] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState<Leave | null>(null);
  const [remarkAction, setRemarkAction] = useState<'approve' | 'reject' | null>(null);
  const [remark, setRemark] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<LeaveStatus | ''>('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [leavesData, studentsData] = await Promise.all([
          leavesApi.list(),
          studentsApi.list(),
        ]);
        setLeaves(leavesData);
        setStudents(studentsData);
      } catch (error) {
        console.error('Failed to load leaves:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleAddLeave = async (data: LeaveCreate) => {
    setIsSubmitting(true);
    try {
      const newLeave = await leavesApi.create(data);
      setLeaves((prev) => [...prev, newLeave]);
      setShowAddModal(false);
    } catch (error) {
      console.error('Failed to create leave:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = (leave: Leave) => {
    setSelectedLeave(leave);
    setRemarkAction('approve');
    setRemark('');
    setShowRemarkModal(true);
  };

  const handleReject = (leave: Leave) => {
    setSelectedLeave(leave);
    setRemarkAction('reject');
    setRemark('');
    setShowRemarkModal(true);
  };

  const handleSubmitRemark = async () => {
    if (!selectedLeave || !remarkAction) return;

    setIsSubmitting(true);
    try {
      const updated = await leavesApi.update(selectedLeave.id, {
        status: remarkAction === 'approve' ? 'approved' : 'rejected',
        reviewer_remarks: remark || undefined,
      });
      setLeaves((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setShowRemarkModal(false);
      setSelectedLeave(null);
      setRemarkAction(null);
    } catch (error) {
      console.error('Failed to update leave:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredLeaves = leaves.filter((leave) => {
    if (statusFilter && leave.status !== statusFilter) return false;

    if (search) {
      const student = students.find((s) => s.id === leave.student_id);
      if (!student) return false;
      const searchLower = search.toLowerCase();
      const fullName = `${student.first_name} ${student.last_name}`.toLowerCase();
      if (!fullName.includes(searchLower)) return false;
    }

    return true;
  });

  // Sort by created_at descending (most recent first)
  const sortedLeaves = [...filteredLeaves].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  if (loading) {
    return <PageLoading message="Loading leave requests..." />;
  }

  return (
    <div className="leaves-page">
      <div className="page-header">
        <div className="page-header__filters">
          <div className="search-input">
            <Search size={18} className="search-input__icon" />
            <Input
              placeholder="Search by student name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as LeaveStatus | '')}
            options={[
              { value: 'pending', label: 'Pending' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' },
            ]}
            placeholder="All Statuses"
          />
        </div>
        <Button onClick={() => setShowAddModal(true)}>
          <Plus size={18} />
          New Leave Request
        </Button>
      </div>

      {sortedLeaves.length === 0 ? (
        <EmptyState
          type="leaves"
          action={
            <Button onClick={() => setShowAddModal(true)}>
              <Plus size={18} />
              New Leave Request
            </Button>
          }
        />
      ) : (
        <div className="leaves-grid">
          {sortedLeaves.map((leave) => {
            const student = students.find((s) => s.id === leave.student_id);
            return (
              <LeaveCard
                key={leave.id}
                leave={leave}
                student={student}
                showActions
                onApprove={() => handleApprove(leave)}
                onReject={() => handleReject(leave)}
              />
            );
          })}
        </div>
      )}

      {/* Add Leave Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="New Leave Request"
        size="md"
      >
        <LeaveForm
          onSubmit={handleAddLeave}
          onCancel={() => setShowAddModal(false)}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* Remark Modal */}
      <Modal
        isOpen={showRemarkModal}
        onClose={() => setShowRemarkModal(false)}
        title={remarkAction === 'approve' ? 'Approve Leave' : 'Reject Leave'}
        size="sm"
      >
        <div className="remark-form">
          <p className="remark-form__message">
            {remarkAction === 'approve'
              ? 'Are you sure you want to approve this leave request?'
              : 'Are you sure you want to reject this leave request?'}
          </p>
          <div className="form-section">
            <label className="input-label">Reviewer Remarks (Optional)</label>
            <textarea
              className="textarea"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="Add any remarks..."
              rows={3}
            />
          </div>
          <div className="form-actions">
            <Button variant="secondary" onClick={() => setShowRemarkModal(false)}>
              Cancel
            </Button>
            <Button
              variant={remarkAction === 'approve' ? 'primary' : 'danger'}
              onClick={handleSubmitRemark}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Processing...'
                : remarkAction === 'approve'
                ? 'Approve'
                : 'Reject'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
