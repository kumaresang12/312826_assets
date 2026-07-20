import { useState, useEffect } from 'react';
import { get_departments, get_doctors, get_doctor_availability, create_appointment_request } from '../api-client';
import type { Department, Doctor, TimeSlot, CreateAppointmentRequest } from '../types';

export default function BookAppointmentPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [availability, setAvailability] = useState<TimeSlot[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [form, setForm] = useState<CreateAppointmentRequest>({
    patient_first_name: '',
    patient_last_name: '',
    patient_phone: '',
    patient_email: '',
    department_id: '',
    doctor_id: '',
    requested_date: '',
    requested_time: '',
    reason_for_visit: '',
    medications: '',
    allergies: '',
    insurance_id: ''
  });
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [referenceId, setReferenceId] = useState<string | null>(null);

  const steps = [
    { number: 1, title: 'Department & Doctor' },
    { number: 2, title: 'Date & Time' },
    { number: 3, title: 'Patient Info' },
    { number: 4, title: 'Medical Details' },
    { number: 5, title: 'Review & Submit' }
  ];

  useEffect(() => {
    loadDepartments();
  }, []);

  useEffect(() => {
    if (form.department_id) {
      loadDoctors(form.department_id);
    }
  }, [form.department_id]);

  useEffect(() => {
    if (form.doctor_id && form.requested_date) {
      loadAvailability();
    }
  }, [form.doctor_id, form.requested_date]);

  const loadDepartments = async () => {
    try {
      const data = await get_departments();
      setDepartments(data.filter(d => d.active));
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const loadDoctors = async (departmentId: string) => {
    try {
      setLoading(true);
      const data = await get_doctors({ department_id: departmentId });
      setDoctors(data.filter(d => d.active));
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAvailability = async () => {
    if (!form.doctor_id || !form.requested_date) return;
    
    try {
      setLoading(true);
      const dateFrom = form.requested_date;
      const dateTo = form.requested_date;
      const data = await get_doctor_availability(form.doctor_id, dateFrom, dateTo);
      setAvailability(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDepartmentChange = (departmentId: string) => {
    setForm({
      ...form,
      department_id: departmentId,
      doctor_id: '',
      requested_date: '',
      requested_time: ''
    });
    setSelectedDoctor(null);
  };

  const handleDoctorChange = (doctorId: string) => {
    const doctor = doctors.find(d => d.id === doctorId) || null;
    setSelectedDoctor(doctor);
    setForm({
      ...form,
      doctor_id: doctorId,
      requested_date: '',
      requested_time: ''
    });
  };

  const handleDateChange = (date: string) => {
    setForm({
      ...form,
      requested_date: date,
      requested_time: ''
    });
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return !!(form.department_id && form.doctor_id);
      case 2:
        return !!(form.requested_date && form.requested_time);
      case 3:
        return !!(form.patient_first_name && form.patient_last_name && form.patient_phone && form.patient_email);
      case 4:
        return !!form.reason_for_visit;
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      const response = await create_appointment_request(form);
      setReferenceId(response.reference_id);
      setToast('Appointment request submitted successfully!');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartOver = () => {
    setCurrentStep(1);
    setForm({
      patient_first_name: '',
      patient_last_name: '',
      patient_phone: '',
      patient_email: '',
      department_id: '',
      doctor_id: '',
      requested_date: '',
      requested_time: '',
      reason_for_visit: '',
      medications: '',
      allergies: '',
      insurance_id: ''
    });
    setSelectedDoctor(null);
    setAvailability([]);
    setReferenceId(null);
  };

  const getAvailableTimeSlots = () => {
    return availability.filter(slot => 
      slot.date === form.requested_date && slot.available
    );
  };

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const today = new Date();
    const maxDate = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000); // 60 days
    return maxDate.toISOString().split('T')[0];
  };

  if (referenceId) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Request Submitted</h1>
          <p className="page-description">Your appointment request has been successfully submitted</p>
        </div>

        <div className="card">
          <div className="card-content">
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div style={{ fontSize: '3rem', color: 'var(--green-500)', marginBottom: '1rem' }}>✓</div>
              <h2>Thank you for your appointment request!</h2>
              <p style={{ margin: '1rem 0', color: 'var(--gray-600)' }}>
                Your reference ID is: <strong>{referenceId}</strong>
              </p>
              <p style={{ margin: '1rem 0', color: 'var(--gray-600)' }}>
                Our staff will review your request and contact you within 24 hours to confirm your appointment.
              </p>
              <button onClick={handleStartOver} className="btn btn-primary">
                Book Another Appointment
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Book Appointment</h1>
        <p className="page-description">Schedule your medical appointment</p>
      </div>

      <div className="wizard-steps">
        {steps.map(step => (
          <div key={step.number} className={`wizard-step ${currentStep === step.number ? 'active' : ''} ${currentStep > step.number ? 'completed' : ''}`}>
            <div className="wizard-step-number">{step.number}</div>
            <div className="wizard-step-title">{step.title}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-content">
          {currentStep === 1 && (
            <div>
              <h3 style={{ marginBottom: '1.5rem' }}>Select Department and Doctor</h3>
              
              <div className="form-group">
                <label className="form-label required">Department</label>
                <select
                  className="form-input"
                  value={form.department_id}
                  onChange={(e) => handleDepartmentChange(e.target.value)}
                >
                  <option value="">Select a department</option>
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                  ))}
                </select>
              </div>

              {form.department_id && (
                <div className="form-group">
                  <label className="form-label required">Doctor</label>
                  <select
                    className="form-input"
                    value={form.doctor_id}
                    onChange={(e) => handleDoctorChange(e.target.value)}
                    disabled={loading}
                  >
                    <option value="">Select a doctor</option>
                    {doctors.map(doctor => (
                      <option key={doctor.id} value={doctor.id}>
                        Dr. {doctor.first_name} {doctor.last_name} - {doctor.specialization}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {selectedDoctor && (
                <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)', marginTop: '1rem' }}>
                  <strong>Selected Doctor:</strong>
                  <p>Dr. {selectedDoctor.first_name} {selectedDoctor.last_name}</p>
                  <p>Specialization: {selectedDoctor.specialization}</p>
                  <p>Department: {selectedDoctor.department_name}</p>
                </div>
              )}
            </div>
          )}

          {currentStep === 2 && (
            <div>
              <h3 style={{ marginBottom: '1.5rem' }}>Select Date and Time</h3>
              
              <div className="form-group">
                <label className="form-label required">Preferred Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.requested_date}
                  onChange={(e) => handleDateChange(e.target.value)}
                  min={getMinDate()}
                  max={getMaxDate()}
                />
              </div>

              {form.requested_date && (
                <div className="form-group">
                  <label className="form-label required">Available Time Slots</label>
                  {loading ? (
                    <div className="loading">Loading available times...</div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(8rem, 1fr))', gap: '0.5rem' }}>
                      {getAvailableTimeSlots().map(slot => (
                        <button
                          key={slot.time}
                          onClick={() => setForm({ ...form, requested_time: slot.time })}
                          className={`btn ${form.requested_time === slot.time ? 'btn-primary' : 'btn-secondary'}`}
                        >
                          {slot.time}
                        </button>
                      ))}
                    </div>
                  )}
                  {!loading && getAvailableTimeSlots().length === 0 && form.requested_date && (
                    <p style={{ color: 'var(--gray-500)' }}>No available time slots for this date.</p>
                  )}
                </div>
              )}
            </div>
          )}

          {currentStep === 3 && (
            <div>
              <h3 style={{ marginBottom: '1.5rem' }}>Patient Information</h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(16rem, 1fr))', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.patient_first_name}
                    onChange={(e) => setForm({ ...form, patient_first_name: e.target.value })}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.patient_last_name}
                    onChange={(e) => setForm({ ...form, patient_last_name: e.target.value })}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label required">Phone Number</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.patient_phone}
                    onChange={(e) => setForm({ ...form, patient_phone: e.target.value })}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label required">Email Address</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.patient_email}
                    onChange={(e) => setForm({ ...form, patient_email: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div>
              <h3 style={{ marginBottom: '1.5rem' }}>Medical Information</h3>
              
              <div className="form-group">
                <label className="form-label required">Reason for Visit</label>
                <textarea
                  className="form-input"
                  rows={4}
                  value={form.reason_for_visit}
                  onChange={(e) => setForm({ ...form, reason_for_visit: e.target.value })}
                  placeholder="Please describe the reason for your visit..."
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Current Medications</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={form.medications || ''}
                  onChange={(e) => setForm({ ...form, medications: e.target.value })}
                  placeholder="List any medications you are currently taking..."
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={form.allergies || ''}
                  onChange={(e) => setForm({ ...form, allergies: e.target.value })}
                  placeholder="List any known allergies..."
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Insurance ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.insurance_id || ''}
                  onChange={(e) => setForm({ ...form, insurance_id: e.target.value })}
                  placeholder="Your insurance ID number"
                />
              </div>
            </div>
          )}

          {currentStep === 5 && (
            <div>
              <h3 style={{ marginBottom: '1.5rem' }}>Review Your Information</h3>
              
              <div className="detail-grid">
                <div>
                  <div className="detail-item">
                    <div className="detail-label">Department</div>
                    <div className="detail-value">
                      {departments.find(d => d.id === form.department_id)?.name}
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Doctor</div>
                    <div className="detail-value">
                      {selectedDoctor ? `Dr. ${selectedDoctor.first_name} ${selectedDoctor.last_name}` : ''}
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Date & Time</div>
                    <div className="detail-value">{form.requested_date} at {form.requested_time}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Patient</div>
                    <div className="detail-value">{form.patient_first_name} {form.patient_last_name}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Contact</div>
                    <div className="detail-value">
                      {form.patient_phone}<br />
                      {form.patient_email}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="detail-item">
                    <div className="detail-label">Reason for Visit</div>
                    <div className="detail-value">{form.reason_for_visit}</div>
                  </div>
                  {form.medications && (
                    <div className="detail-item">
                      <div className="detail-label">Medications</div>
                      <div className="detail-value">{form.medications}</div>
                    </div>
                  )}
                  {form.allergies && (
                    <div className="detail-item">
                      <div className="detail-label">Allergies</div>
                      <div className="detail-value">{form.allergies}</div>
                    </div>
                  )}
                  {form.insurance_id && (
                    <div className="detail-item">
                      <div className="detail-label">Insurance ID</div>
                      <div className="detail-value">{form.insurance_id}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="wizard-actions">
            <div>
              {currentStep > 1 && (
                <button onClick={handlePrevious} className="btn btn-secondary">
                  Previous Step
                </button>
              )}
            </div>
            <div>
              {currentStep < 5 ? (
                <button 
                  onClick={handleNext} 
                  className="btn btn-primary"
                  disabled={!validateStep(currentStep)}
                >
                  Next Step
                </button>
              ) : (
                <button 
                  onClick={handleSubmit} 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${referenceId ? 'success' : 'error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}