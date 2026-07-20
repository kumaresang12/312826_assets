import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment_request, update_appointment_request_status } from '../api-client';
import type { AppointmentRequest, UpdateAppointmentRequest } from '../types';

export default function AppointmentRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<AppointmentRequest | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [confirmForm, setConfirmForm] = useState({
    confirmed_date: '',
    confirmed_time: ''
  });
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadRequest();
    }
  }, [id]);

  const loadRequest = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await get_appointment_request(id);
      setRequest(data);
      setConfirmForm({
        confirmed_date: data.requested_date,
        confirmed_time: data.requested_time
      });
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!id || !request) return;
    
    try {
      setProcessing(true);
      const updateData: UpdateAppointmentRequest = {
        status: 'CONFIRMED',
        confirmed_date: confirmForm.confirmed_date,
        confirmed_time: confirmForm.confirmed_time,
        processed_by: 'current-user-id' // In real app, this would come from auth context
      };
      
      await update_appointment_request_status(id, updateData);
      setToast('Appointment request confirmed successfully');
      setShowConfirmModal(false);
      navigate('/appointment-requests');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!id || !rejectReason.trim()) return;
    
    try {
      setProcessing(true);
      const updateData: UpdateAppointmentRequest = {
        status: 'REJECTED',
        rejection_reason: rejectReason,
        processed_by: 'current-user-id' // In real app, this would come from auth context
      };
      
      await update_appointment_request_status(id, updateData);
      setToast('Appointment request rejected');
      setShowRejectModal(false);
      navigate('/appointment-requests');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  const getStatusPill = (status: string) => {
    const statusClass = `status-${status.toLowerCase()}`;
    return <span className={`status-pill ${statusClass}`}>{status}</span>;
  };

  if (loading) {
    return <div className="loading">Loading appointment request...</div>;
  }

  if (!request) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">Request not found</div>
        <button onClick={() => navigate('/appointment-requests')} className="btn btn-primary">
          Back to Requests
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointment Request Details</h1>
        <p className="page-description">Reference: {request.reference_id}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Request Information</h2>
          <div className="actions">
            {request.status === 'PENDING' && (
              <>
                <button
                  onClick={() => setShowConfirmModal(true)}
                  className="btn btn-primary"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setShowRejectModal(true)}
                  className="btn btn-danger"
                >
                  Reject
                </button>
              </>
            )}
            <button onClick={() => navigate('/appointment-requests')} className="btn btn-secondary">
              Back
            </button>
          </div>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div>
              <div className="detail-item">
                <div className="detail-label">Reference ID</div>
                <div className="detail-value">{request.reference_id}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Status</div>
                <div className="detail-value">{getStatusPill(request.status)}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Patient Name</div>
                <div className="detail-value">{request.patient_first_name} {request.patient_last_name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Phone</div>
                <div className="detail-value">
                  <a href={`tel:${request.patient_phone}`} className="link">
                    {request.patient_phone}
                  </a>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Email</div>
                <div className="detail-value">
                  <a href={`mailto:${request.patient_email}`} className="link">
                    {request.patient_email}
                  </a>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Department</div>
                <div className="detail-value">{request.department_name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Doctor</div>
                <div className="detail-value">{request.doctor_name}</div>
              </div>
            </div>
            <div>
              <div className="detail-item">
                <div className="detail-label">Requested Date</div>
                <div className="detail-value">{request.requested_date}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Requested Time</div>
                <div className="detail-value">{request.requested_time}</div>
              </div>
              {request.confirmed_date && (
                <div className="detail-item">
                  <div className="detail-label">Confirmed Date</div>
                  <div className="detail-value">{request.confirmed_date}</div>
                </div>
              )}
              {request.confirmed_time && (
                <div className="detail-item">
                  <div className="detail-label">Confirmed Time</div>
                  <div className="detail-value">{request.confirmed_time}</div>
                </div>
              )}
              <div className="detail-item">
                <div className="detail-label">Reason for Visit</div>
                <div className="detail-value">{request.reason_for_visit}</div>
              </div>
              {request.medications && (
                <div className="detail-item">
                  <div className="detail-label">Medications</div>
                  <div className="detail-value">{request.medications}</div>
                </div>
              )}
              {request.allergies && (
                <div className="detail-item">
                  <div className="detail-label">Allergies</div>
                  <div className="detail-value">{request.allergies}</div>
                </div>
              )}
              {request.insurance_id && (
                <div className="detail-item">
                  <div className="detail-label">Insurance ID</div>
                  <div className="detail-value">{request.insurance_id}</div>
                </div>
              )}
              {request.rejection_reason && (
                <div className="detail-item">
                  <div className="detail-label">Rejection Reason</div>
                  <div className="detail-value">{request.rejection_reason}</div>
                </div>
              )}
              <div className="detail-item">
                <div className="detail-label">Created</div>
                <div className="detail-value">{new Date(request.created_at).toLocaleString()}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Updated</div>
                <div className="detail-value">{new Date(request.updated_at).toLocaleString()}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showConfirmModal && (
        <div className="modal-backdrop" onClick={() => setShowConfirmModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Confirm Appointment</h3>
              <button onClick={() => setShowConfirmModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label required">Confirmed Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={confirmForm.confirmed_date}
                  onChange={(e) => setConfirmForm({ ...confirmForm, confirmed_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Confirmed Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={confirmForm.confirmed_time}
                  onChange={(e) => setConfirmForm({ ...confirmForm, confirmed_time: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="btn btn-secondary"
                disabled={processing}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                className="btn btn-primary"
                disabled={processing || !confirmForm.confirmed_date || !confirmForm.confirmed_time}
              >
                {processing ? 'Confirming...' : 'Confirm Appointment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectModal && (
        <div className="modal-backdrop" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Appointment</h3>
              <button onClick={() => setShowRejectModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label required">Rejection Reason</label>
                <textarea
                  className="form-input"
                  rows={4}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Please provide a reason for rejection..."
                />
              </div>
            </div>
            <div className="modal-actions">
              <button
                onClick={() => setShowRejectModal(false)}
                className="btn btn-secondary"
                disabled={processing}
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                className="btn btn-danger"
                disabled={processing || !rejectReason.trim()}
              >
                {processing ? 'Rejecting...' : 'Reject Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}