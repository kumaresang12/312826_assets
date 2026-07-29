import { useState } from 'react';
import {
  Search,
  UserCheck,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle,
  User,
  Phone,
} from 'lucide-react';
import {
  getAppointments,
  getPatients,
  getPatientByMrn,
  checkInPatient,
} from '../api-client';
import type {
  AppointmentWithDetails,
  Patient,
  CheckInResponse,
  QueuePriority,
} from '../types';

function CheckIn() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'mrn' | 'name' | 'reference'>('mrn');
  const [searchResults, setSearchResults] = useState<AppointmentWithDetails[]>([]);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | null>(null);
  const [patientDetails, setPatientDetails] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkInResult, setCheckInResult] = useState<CheckInResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [priority, setPriority] = useState<QueuePriority>('SCHEDULED');
  const [notes, setNotes] = useState('');
  const [checkInLoading, setCheckInLoading] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    try {
      setLoading(true);
      setError(null);
      setSearchResults([]);
      setSelectedAppointment(null);
      setPatientDetails(null);
      setCheckInResult(null);

      if (searchType === 'mrn') {
        // Search by MRN - first find the patient, then their appointments
        try {
          const patient = await getPatientByMrn(searchQuery.trim());
          const appointments = await getAppointments({
            patient_id: patient.id,
            appointment_date: today,
          });
          // Filter only appointments that can be checked in
          const eligibleAppointments = appointments.filter(
            (apt) => ['SCHEDULED', 'CONFIRMED'].includes(apt.status)
          );
          setSearchResults(eligibleAppointments);
          if (eligibleAppointments.length === 0) {
            setError('No appointments found for today that can be checked in.');
          }
        } catch {
          setError('Patient not found with the provided MRN.');
        }
      } else if (searchType === 'name') {
        // Search by name
        const patients = await getPatients(searchQuery.trim());
        if (patients.length === 0) {
          setError('No patients found with that name.');
          return;
        }

        // Get appointments for all found patients
        const allAppointments: AppointmentWithDetails[] = [];
        for (const patient of patients.slice(0, 5)) {
          const appointments = await getAppointments({
            patient_id: patient.id,
            appointment_date: today,
          });
          const eligibleAppointments = appointments.filter(
            (apt) => ['SCHEDULED', 'CONFIRMED'].includes(apt.status)
          );
          allAppointments.push(...eligibleAppointments);
        }
        setSearchResults(allAppointments);
        if (allAppointments.length === 0) {
          setError('No appointments found for today that can be checked in.');
        }
      } else {
        // Search by reference number
        const appointments = await getAppointments({ appointment_date: today });
        const found = appointments.filter(
          (apt) =>
            apt.reference_number.toLowerCase().includes(searchQuery.toLowerCase()) &&
            ['SCHEDULED', 'CONFIRMED'].includes(apt.status)
        );
        setSearchResults(found);
        if (found.length === 0) {
          setError('No appointments found with that reference number.');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAppointment = async (appointment: AppointmentWithDetails) => {
    setSelectedAppointment(appointment);
    setCheckInResult(null);
    setPriority('SCHEDULED');
    setNotes('');

    try {
      const patients = await getPatients();
      const patient = patients.find((p) => p.id === appointment.patient_id);
      setPatientDetails(patient || null);
    } catch {
      // Ignore error, just won't show patient details
    }
  };

  const handleCheckIn = async () => {
    if (!selectedAppointment) return;

    try {
      setCheckInLoading(true);
      setError(null);

      const result = await checkInPatient({
        appointment_id: selectedAppointment.id,
        priority,
        notes: notes || null,
      });

      setCheckInResult(result);
      // Remove the checked-in appointment from results
      setSearchResults((prev) =>
        prev.filter((apt) => apt.id !== selectedAppointment.id)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check-in failed');
    } finally {
      setCheckInLoading(false);
    }
  };

  const resetForm = () => {
    setSearchQuery('');
    setSearchResults([]);
    setSelectedAppointment(null);
    setPatientDetails(null);
    setCheckInResult(null);
    setError(null);
    setPriority('SCHEDULED');
    setNotes('');
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { class: string; label: string }> = {
      SCHEDULED: { class: 'badge-primary', label: 'Scheduled' },
      CONFIRMED: { class: 'badge-teal', label: 'Confirmed' },
    };
    const badge = statusMap[status] || { class: 'badge-gray', label: status };
    return <span className={`badge ${badge.class}`}>{badge.label}</span>;
  };

  return (
    <div>
      {/* Check-in Success Result */}
      {checkInResult && (
        <div className="checkin-result" style={{ marginBottom: 'var(--spacing-6)' }}>
          <CheckCircle
            size={48}
            style={{ color: 'var(--color-success-600)', marginBottom: 'var(--spacing-4)' }}
          />
          <div className="checkin-token">{checkInResult.token_number}</div>
          <div className="checkin-position">
            Queue Position: #{checkInResult.position}
          </div>
          {checkInResult.estimated_wait_minutes !== null && (
            <div style={{ marginTop: 'var(--spacing-2)', color: 'var(--text-secondary)' }}>
              Estimated Wait: ~{checkInResult.estimated_wait_minutes} minutes
            </div>
          )}
          <button
            className="btn btn-primary"
            style={{ marginTop: 'var(--spacing-4)' }}
            onClick={resetForm}
          >
            Check In Another Patient
          </button>
        </div>
      )}

      {!checkInResult && (
        <>
          {/* Search Section */}
          <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
            <div className="card-header">
              <h3 className="card-title">Patient Check-In</h3>
            </div>
            <div className="card-body">
              <div className="tabs" style={{ marginBottom: 'var(--spacing-4)' }}>
                <button
                  className={`tab ${searchType === 'mrn' ? 'active' : ''}`}
                  onClick={() => setSearchType('mrn')}
                >
                  Search by MRN
                </button>
                <button
                  className={`tab ${searchType === 'name' ? 'active' : ''}`}
                  onClick={() => setSearchType('name')}
                >
                  Search by Name
                </button>
                <button
                  className={`tab ${searchType === 'reference' ? 'active' : ''}`}
                  onClick={() => setSearchType('reference')}
                >
                  Search by Reference
                </button>
              </div>

              <div style={{ display: 'flex', gap: 'var(--spacing-3)' }}>
                <div className="search-input-wrapper" style={{ flex: 1 }}>
                  <Search size={18} />
                  <input
                    type="text"
                    className="form-input"
                    placeholder={
                      searchType === 'mrn'
                        ? 'Enter patient MRN (e.g., MRN-123456)'
                        : searchType === 'name'
                        ? 'Enter patient name'
                        : 'Enter appointment reference (e.g., APT-123456)'
                    }
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  />
                </div>
                <button
                  className="btn btn-primary"
                  onClick={handleSearch}
                  disabled={loading || !searchQuery.trim()}
                >
                  {loading ? 'Searching...' : 'Search'}
                </button>
              </div>

              {error && (
                <div
                  style={{
                    marginTop: 'var(--spacing-4)',
                    padding: 'var(--spacing-3)',
                    background: 'var(--color-error-50)',
                    borderRadius: 'var(--radius-lg)',
                    color: 'var(--color-error-700)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--spacing-2)',
                  }}
                >
                  <AlertTriangle size={18} />
                  {error}
                </div>
              )}
            </div>
          </div>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Today's Appointments</h3>
                  <span className="badge badge-primary">{searchResults.length}</span>
                </div>
                <div className="card-body" style={{ padding: 0 }}>
                  {searchResults.map((apt) => (
                    <div
                      key={apt.id}
                      onClick={() => handleSelectAppointment(apt)}
                      style={{
                        padding: 'var(--spacing-4)',
                        borderBottom: '1px solid var(--color-gray-100)',
                        cursor: 'pointer',
                        background:
                          selectedAppointment?.id === apt.id
                            ? 'var(--color-primary-50)'
                            : 'transparent',
                        transition: 'background var(--transition-fast)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: 'var(--spacing-2)',
                        }}
                      >
                        <span style={{ fontWeight: 600 }}>{apt.patient_name}</span>
                        {getStatusBadge(apt.status)}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          gap: 'var(--spacing-4)',
                          fontSize: 'var(--font-size-sm)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}>
                          <Clock size={14} />
                          {apt.start_time}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}>
                          <User size={14} />
                          {apt.doctor_name}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: 'var(--font-size-xs)',
                          color: 'var(--text-tertiary)',
                          marginTop: 'var(--spacing-1)',
                        }}
                      >
                        Ref: {apt.reference_number}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Check-in Form */}
              {selectedAppointment && (
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Check-In Details</h3>
                  </div>
                  <div className="card-body">
                    {/* Appointment Summary */}
                    <div
                      style={{
                        background: 'var(--color-gray-50)',
                        padding: 'var(--spacing-4)',
                        borderRadius: 'var(--radius-lg)',
                        marginBottom: 'var(--spacing-4)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: 'var(--spacing-3)',
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: 'var(--font-size-lg)' }}>
                          {selectedAppointment.patient_name}
                        </span>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: 'var(--font-size-sm)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {selectedAppointment.reference_number}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: 'var(--spacing-3)',
                          fontSize: 'var(--font-size-sm)',
                        }}
                      >
                        <div>
                          <div style={{ color: 'var(--text-tertiary)', marginBottom: 'var(--spacing-1)' }}>
                            Appointment Time
                          </div>
                          <div style={{ fontWeight: 500 }}>
                            {selectedAppointment.start_time} - {selectedAppointment.end_time}
                          </div>
                        </div>
                        <div>
                          <div style={{ color: 'var(--text-tertiary)', marginBottom: 'var(--spacing-1)' }}>
                            Doctor
                          </div>
                          <div style={{ fontWeight: 500 }}>{selectedAppointment.doctor_name}</div>
                        </div>
                        <div>
                          <div style={{ color: 'var(--text-tertiary)', marginBottom: 'var(--spacing-1)' }}>
                            Department
                          </div>
                          <div style={{ fontWeight: 500 }}>{selectedAppointment.department_name}</div>
                        </div>
                        <div>
                          <div style={{ color: 'var(--text-tertiary)', marginBottom: 'var(--spacing-1)' }}>
                            Visit Type
                          </div>
                          <div style={{ fontWeight: 500 }}>{selectedAppointment.visit_type}</div>
                        </div>
                      </div>
                    </div>

                    {/* Patient Details */}
                    {patientDetails && (
                      <div
                        style={{
                          padding: 'var(--spacing-4)',
                          border: '1px solid var(--color-gray-200)',
                          borderRadius: 'var(--radius-lg)',
                          marginBottom: 'var(--spacing-4)',
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 600,
                            marginBottom: 'var(--spacing-3)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--spacing-2)',
                          }}
                        >
                          <User size={18} />
                          Patient Information
                        </div>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: 'var(--spacing-2)',
                            fontSize: 'var(--font-size-sm)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                            <span style={{ color: 'var(--text-tertiary)' }}>MRN:</span>
                            <span style={{ fontFamily: 'monospace' }}>{patientDetails.mrn}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                            <Phone size={14} style={{ color: 'var(--text-tertiary)' }} />
                            {patientDetails.phone_primary}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Check-in Options */}
                    <div className="form-group">
                      <label className="form-label">Priority</label>
                      <select
                        className="form-select"
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as QueuePriority)}
                      >
                        <option value="SCHEDULED">Scheduled</option>
                        <option value="WALK_IN">Walk-In</option>
                        <option value="EMERGENCY">Emergency</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Notes (Optional)</label>
                      <textarea
                        className="form-textarea"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Any special notes for the visit..."
                        style={{ minHeight: '80px' }}
                      />
                    </div>

                    <button
                      className="btn btn-success btn-lg"
                      style={{ width: '100%' }}
                      onClick={handleCheckIn}
                      disabled={checkInLoading}
                    >
                      <UserCheck size={20} />
                      {checkInLoading ? 'Processing...' : 'Complete Check-In'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Empty State */}
          {searchResults.length === 0 && !loading && !error && (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Calendar size={32} />
                </div>
                <h3 className="empty-state-title">Search for a Patient</h3>
                <p className="empty-state-description">
                  Enter a patient's MRN, name, or appointment reference number to check them in for their
                  appointment.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default CheckIn;
