import { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Calendar,
  X,
  Clock,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import {
  getAppointments,
  getDepartments,
  getDoctors,
  getPatients,
  getAvailability,
  createAppointment,
  updateAppointment,
} from '../api-client';
import type {
  AppointmentWithDetails,
  Department,
  Doctor,
  Patient,
  AvailabilitySlot,
  AppointmentCreate,
  AppointmentStatus,
  VisitType,
} from '../types';

function Appointments() {
  const [appointments, setAppointments] = useState<AppointmentWithDetails[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterDoctor, setFilterDoctor] = useState('');
  const [filterStatus, setFilterStatus] = useState<AppointmentStatus | ''>('');

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);
  const [availableSlots, setAvailableSlots] = useState<AvailabilitySlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  // Booking form
  const [bookingStep, setBookingStep] = useState<'slots' | 'details'>('slots');
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookingDepartment, setBookingDepartment] = useState('');
  const [bookingDoctor, setBookingDoctor] = useState('');
  const [patientSearch, setPatientSearch] = useState('');
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [visitType, setVisitType] = useState<VisitType>('NEW');
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [filterDate, filterDepartment, filterDoctor, filterStatus]);

  useEffect(() => {
    if (bookingDepartment && bookingDate) {
      loadAvailableSlots();
    }
  }, [bookingDepartment, bookingDoctor, bookingDate]);

  useEffect(() => {
    if (patientSearch.length >= 2) {
      const filtered = patients.filter(
        (p) =>
          p.first_name.toLowerCase().includes(patientSearch.toLowerCase()) ||
          p.last_name.toLowerCase().includes(patientSearch.toLowerCase()) ||
          p.mrn.toLowerCase().includes(patientSearch.toLowerCase())
      );
      setFilteredPatients(filtered.slice(0, 5));
    } else {
      setFilteredPatients([]);
    }
  }, [patientSearch, patients]);

  const loadInitialData = async () => {
    try {
      const [depts, docs, pts] = await Promise.all([
        getDepartments(),
        getDoctors(),
        getPatients(),
      ]);
      setDepartments(depts);
      setDoctors(docs);
      setPatients(pts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    }
  };

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const data = await getAppointments({
        appointment_date: filterDate || undefined,
        department_id: filterDepartment || undefined,
        doctor_id: filterDoctor || undefined,
        status: filterStatus || undefined,
      });
      setAppointments(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableSlots = async () => {
    try {
      setSlotsLoading(true);
      const data = await getAvailability({
        department_id: bookingDepartment || undefined,
        doctor_id: bookingDoctor || undefined,
        start_date: bookingDate,
        end_date: bookingDate,
      });
      setAvailableSlots(data.filter((s) => s.is_available));
    } catch (err) {
      console.error('Failed to load slots:', err);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleBookAppointment = async () => {
    if (!selectedPatient || !selectedSlot) return;

    try {
      setBookingLoading(true);
      const appointmentData: AppointmentCreate = {
        patient_id: selectedPatient.id,
        doctor_id: selectedSlot.doctor_id,
        department_id: selectedSlot.department_id,
        appointment_date: selectedSlot.date,
        start_time: selectedSlot.start_time,
        end_time: selectedSlot.end_time,
        visit_type: visitType,
        reason_for_visit: reasonForVisit || null,
      };

      await createAppointment(appointmentData);
      setShowModal(false);
      resetBookingForm();
      loadAppointments();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to book appointment');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;

    try {
      await updateAppointment(appointmentId, {
        status: 'CANCELLED',
        cancellation_reason: 'Cancelled by staff',
      });
      loadAppointments();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to cancel appointment');
    }
  };

  const resetBookingForm = () => {
    setBookingStep('slots');
    setSelectedSlot(null);
    setSelectedPatient(null);
    setPatientSearch('');
    setVisitType('NEW');
    setReasonForVisit('');
    setBookingDepartment('');
    setBookingDoctor('');
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { class: string; label: string }> = {
      SCHEDULED: { class: 'badge-primary', label: 'Scheduled' },
      CONFIRMED: { class: 'badge-teal', label: 'Confirmed' },
      CHECKED_IN: { class: 'badge-success', label: 'Checked In' },
      IN_PROGRESS: { class: 'badge-warning', label: 'In Progress' },
      COMPLETED: { class: 'badge-gray', label: 'Completed' },
      CANCELLED: { class: 'badge-error', label: 'Cancelled' },
      NO_SHOW: { class: 'badge-error', label: 'No Show' },
    };
    const badge = statusMap[status] || { class: 'badge-gray', label: status };
    return <span className={`badge ${badge.class}`}>{badge.label}</span>;
  };

  const filteredDoctors = bookingDepartment
    ? doctors.filter((d) => d.department_id === bookingDepartment)
    : doctors;

  // Pagination
  const totalPages = Math.ceil(appointments.length / itemsPerPage);
  const paginatedAppointments = appointments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div>
      {/* Filter Bar */}
      <div className="filter-bar">
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input
            type="date"
            className="form-input"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Department</label>
          <select
            className="form-select"
            value={filterDepartment}
            onChange={(e) => setFilterDepartment(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Doctor</label>
          <select
            className="form-select"
            value={filterDoctor}
            onChange={(e) => setFilterDoctor(e.target.value)}
          >
            <option value="">All Doctors</option>
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                Dr. {doc.first_name} {doc.last_name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="form-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as AppointmentStatus | '')}
          >
            <option value="">All Status</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="NO_SHOW">No Show</option>
          </select>
        </div>

        <div className="filter-group" style={{ marginLeft: 'auto', alignSelf: 'flex-end' }}>
          <button
            className="btn btn-primary"
            onClick={() => {
              setShowModal(true);
              setBookingDate(filterDate || new Date().toISOString().split('T')[0]);
            }}
          >
            <Plus size={18} />
            New Appointment
          </button>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            Appointments {filterDate && `- ${new Date(filterDate + 'T00:00:00').toLocaleDateString()}`}
          </h3>
          <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
            {appointments.length} appointments
          </span>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner" />
          </div>
        ) : error ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <AlertTriangle size={32} />
            </div>
            <p className="empty-state-description">{error}</p>
          </div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Calendar size={32} />
            </div>
            <h3 className="empty-state-title">No Appointments Found</h3>
            <p className="empty-state-description">
              No appointments match your filter criteria.
            </p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Time</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Department</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedAppointments.map((apt) => (
                    <tr key={apt.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 500 }}>
                        {apt.reference_number}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                          <Clock size={14} style={{ color: 'var(--text-tertiary)' }} />
                          {apt.start_time}
                        </div>
                      </td>
                      <td>{apt.patient_name}</td>
                      <td>{apt.doctor_name}</td>
                      <td>{apt.department_name}</td>
                      <td>
                        <span className="badge badge-gray">{apt.visit_type}</span>
                      </td>
                      <td>{getStatusBadge(apt.status)}</td>
                      <td>
                        <div className="table-actions">
                          {['SCHEDULED', 'CONFIRMED'].includes(apt.status) && (
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleCancelAppointment(apt.id)}
                              title="Cancel"
                            >
                              <X size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="pagination">
              <div className="pagination-info">
                Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
                {Math.min(currentPage * itemsPerPage, appointments.length)} of {appointments.length}
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Booking Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {bookingStep === 'slots' ? 'Select Appointment Slot' : 'Patient Details'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              {bookingStep === 'slots' ? (
                <>
                  <div className="grid-2" style={{ marginBottom: 'var(--spacing-4)' }}>
                    <div className="form-group">
                      <label className="form-label">Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Department</label>
                      <select
                        className="form-select"
                        value={bookingDepartment}
                        onChange={(e) => {
                          setBookingDepartment(e.target.value);
                          setBookingDoctor('');
                        }}
                      >
                        <option value="">Select Department</option>
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {bookingDepartment && (
                    <div className="form-group">
                      <label className="form-label">Doctor (Optional)</label>
                      <select
                        className="form-select"
                        value={bookingDoctor}
                        onChange={(e) => setBookingDoctor(e.target.value)}
                      >
                        <option value="">Any Available Doctor</option>
                        {filteredDoctors.map((doc) => (
                          <option key={doc.id} value={doc.id}>
                            Dr. {doc.first_name} {doc.last_name} - {doc.specialization}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div style={{ marginTop: 'var(--spacing-4)' }}>
                    <label className="form-label">Available Slots</label>
                    {slotsLoading ? (
                      <div className="loading-container">
                        <div className="loading-spinner" />
                      </div>
                    ) : availableSlots.length === 0 ? (
                      <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
                        <p className="empty-state-description">
                          {bookingDepartment
                            ? 'No available slots for the selected criteria'
                            : 'Select a department to view available slots'}
                        </p>
                      </div>
                    ) : (
                      <div className="slots-grid">
                        {availableSlots.map((slot, index) => (
                          <div
                            key={index}
                            className={`appointment-slot ${
                              selectedSlot === slot ? 'selected' : ''
                            }`}
                            onClick={() => setSelectedSlot(slot)}
                          >
                            <div className="appointment-slot-time">{slot.start_time}</div>
                            <div
                              style={{
                                fontSize: 'var(--font-size-xs)',
                                color: selectedSlot === slot ? 'inherit' : 'var(--text-secondary)',
                              }}
                            >
                              {slot.doctor_name}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {selectedSlot && (
                    <div
                      style={{
                        background: 'var(--color-primary-50)',
                        padding: 'var(--spacing-4)',
                        borderRadius: 'var(--radius-lg)',
                        marginBottom: 'var(--spacing-4)',
                      }}
                    >
                      <div style={{ fontWeight: 600, marginBottom: 'var(--spacing-2)' }}>
                        Selected Slot
                      </div>
                      <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                        {new Date(selectedSlot.date + 'T00:00:00').toLocaleDateString()} at {selectedSlot.start_time}
                        <br />
                        {selectedSlot.doctor_name} - {selectedSlot.department_name}
                      </div>
                    </div>
                  )}

                  <div className="form-group">
                    <label className="form-label">Search Patient</label>
                    <div className="search-input-wrapper">
                      <Search size={18} />
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Search by name or MRN..."
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                      />
                    </div>
                    {filteredPatients.length > 0 && !selectedPatient && (
                      <div
                        style={{
                          border: '1px solid var(--color-gray-200)',
                          borderRadius: 'var(--radius-lg)',
                          marginTop: 'var(--spacing-2)',
                          maxHeight: '200px',
                          overflow: 'auto',
                        }}
                      >
                        {filteredPatients.map((patient) => (
                          <div
                            key={patient.id}
                            style={{
                              padding: 'var(--spacing-3)',
                              cursor: 'pointer',
                              borderBottom: '1px solid var(--color-gray-100)',
                            }}
                            onClick={() => {
                              setSelectedPatient(patient);
                              setPatientSearch(`${patient.first_name} ${patient.last_name}`);
                            }}
                          >
                            <div style={{ fontWeight: 500 }}>
                              {patient.first_name} {patient.last_name}
                            </div>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
                              MRN: {patient.mrn} | Phone: {patient.phone_primary}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {selectedPatient && (
                    <div
                      style={{
                        background: 'var(--color-success-50)',
                        padding: 'var(--spacing-3)',
                        borderRadius: 'var(--radius-lg)',
                        marginBottom: 'var(--spacing-4)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 500 }}>
                          {selectedPatient.first_name} {selectedPatient.last_name}
                        </div>
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
                          MRN: {selectedPatient.mrn}
                        </div>
                      </div>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setSelectedPatient(null);
                          setPatientSearch('');
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}

                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Visit Type</label>
                      <select
                        className="form-select"
                        value={visitType}
                        onChange={(e) => setVisitType(e.target.value as VisitType)}
                      >
                        <option value="NEW">New Visit</option>
                        <option value="FOLLOW_UP">Follow Up</option>
                        <option value="EMERGENCY">Emergency</option>
                        <option value="PROCEDURE">Procedure</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Reason for Visit (Optional)</label>
                    <textarea
                      className="form-textarea"
                      value={reasonForVisit}
                      onChange={(e) => setReasonForVisit(e.target.value)}
                      placeholder="Brief description of the reason for visit..."
                    />
                  </div>
                </>
              )}
            </div>

            <div className="modal-footer">
              {bookingStep === 'details' && (
                <button
                  className="btn btn-secondary"
                  onClick={() => setBookingStep('slots')}
                >
                  Back
                </button>
              )}
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              {bookingStep === 'slots' ? (
                <button
                  className="btn btn-primary"
                  disabled={!selectedSlot}
                  onClick={() => setBookingStep('details')}
                >
                  Continue
                </button>
              ) : (
                <button
                  className="btn btn-primary"
                  disabled={!selectedPatient || bookingLoading}
                  onClick={handleBookAppointment}
                >
                  {bookingLoading ? 'Booking...' : 'Book Appointment'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Appointments;
