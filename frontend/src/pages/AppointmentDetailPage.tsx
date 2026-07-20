import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_appointment, cancel_appointment } from '../api-client';
import type { Appointment } from '../types';

export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadAppointment();
    }
  }, [id]);

  const loadAppointment = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await get_appointment(id);
      setAppointment(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!id || !appointment) return;
    
    if (!window.confirm('Are you sure you want to cancel this appointment?')) {
      return;
    }

    try {
      setCancelling(true);
      await cancel_appointment(id);
      setToast('Appointment cancelled successfully');
      navigate('/appointments');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setCancelling(false);
    }
  };

  const getStatusPill = (status: string) => {
    const statusClass = `status-${status.toLowerCase()}`;
    return <span className={`status-pill ${statusClass}`}>{status}</span>;
  };

  if (loading) {
    return <div className="loading">Loading appointment...</div>;
  }

  if (!appointment) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">Appointment not found</div>
        <button onClick={() => navigate('/appointments')} className="btn btn-primary">
          Back to Appointments
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointment Details</h1>
        <p className="page-description">
          {appointment.patient_first_name} {appointment.patient_last_name}
        </p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Appointment Information</h2>
          <div className="actions">
            {appointment.status === 'SCHEDULED' && (
              <button
                onClick={handleCancel}
                className="btn btn-danger"
                disabled={cancelling}
              >
                {cancelling ? 'Cancelling...' : 'Cancel Appointment'}
              </button>
            )}
            <button onClick={() => navigate('/appointments')} className="btn btn-secondary">
              Back
            </button>
          </div>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div>
              <div className="detail-item">
                <div className="detail-label">Status</div>
                <div className="detail-value">{getStatusPill(appointment.status)}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Patient Name</div>
                <div className="detail-value">
                  {appointment.patient_first_name} {appointment.patient_last_name}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Phone</div>
                <div className="detail-value">
                  <a href={`tel:${appointment.patient_phone}`} className="link">
                    {appointment.patient_phone}
                  </a>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Email</div>
                <div className="detail-value">
                  <a href={`mailto:${appointment.patient_email}`} className="link">
                    {appointment.patient_email}
                  </a>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Department</div>
                <div className="detail-value">{appointment.department_name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Doctor</div>
                <div className="detail-value">{appointment.doctor_name}</div>
              </div>
            </div>
            <div>
              <div className="detail-item">
                <div className="detail-label">Appointment Date</div>
                <div className="detail-value">{appointment.appointment_date}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Appointment Time</div>
                <div className="detail-value">{appointment.appointment_time}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Reason for Visit</div>
                <div className="detail-value">{appointment.reason_for_visit}</div>
              </div>
              {appointment.medications && (
                <div className="detail-item">
                  <div className="detail-label">Medications</div>
                  <div className="detail-value">{appointment.medications}</div>
                </div>
              )}
              {appointment.allergies && (
                <div className="detail-item">
                  <div className="detail-label">Allergies</div>
                  <div className="detail-value">{appointment.allergies}</div>
                </div>
              )}
              {appointment.insurance_id && (
                <div className="detail-item">
                  <div className="detail-label">Insurance ID</div>
                  <div className="detail-value">{appointment.insurance_id}</div>
                </div>
              )}
              <div className="detail-item">
                <div className="detail-label">Created</div>
                <div className="detail-value">{new Date(appointment.created_at).toLocaleString()}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Updated</div>
                <div className="detail-value">{new Date(appointment.updated_at).toLocaleString()}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}