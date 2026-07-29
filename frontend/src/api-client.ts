import type {
  Patient,
  PatientCreate,
  PatientUpdate,
  Doctor,
  DoctorCreate,
  Department,
  DepartmentCreate,
  Appointment,
  AppointmentWithDetails,
  AppointmentCreate,
  AppointmentUpdate,
  AppointmentStatus,
  Queue,
  QueueEntry,
  QueueEntryWithDetails,
  QueueEntryUpdate,
  QueueEntryStatus,
  User,
  DoctorSchedule,
  DoctorScheduleCreate,
  AvailabilitySlot,
  DashboardStats,
  QueueStats,
  CheckInRequest,
  CheckInResponse,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP error ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}


// ==================== HEALTH ====================

export async function healthCheck(): Promise<{ status: string; service: string; version: string }> {
  return request('/api/health');
}


// ==================== DASHBOARD ====================

export async function getDashboardStats(): Promise<DashboardStats> {
  return request('/api/dashboard/stats');
}


// ==================== PATIENTS ====================

export async function getPatients(search?: string, limit?: number): Promise<Patient[]> {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (limit) params.append('limit', limit.toString());
  const query = params.toString();
  return request(`/api/patients${query ? `?${query}` : ''}`);
}

export async function getPatient(patientId: string): Promise<Patient> {
  return request(`/api/patients/${patientId}`);
}

export async function getPatientByMrn(mrn: string): Promise<Patient> {
  return request(`/api/patients/mrn/${mrn}`);
}

export async function createPatient(data: PatientCreate): Promise<Patient> {
  return request('/api/patients', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updatePatient(patientId: string, data: PatientUpdate): Promise<Patient> {
  return request(`/api/patients/${patientId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deletePatient(patientId: string): Promise<void> {
  return request(`/api/patients/${patientId}`, {
    method: 'DELETE',
  });
}


// ==================== DOCTORS ====================

export async function getDoctors(departmentId?: string, activeOnly?: boolean): Promise<Doctor[]> {
  const params = new URLSearchParams();
  if (departmentId) params.append('department_id', departmentId);
  if (activeOnly !== undefined) params.append('active_only', activeOnly.toString());
  const query = params.toString();
  return request(`/api/doctors${query ? `?${query}` : ''}`);
}

export async function getDoctor(doctorId: string): Promise<Doctor> {
  return request(`/api/doctors/${doctorId}`);
}

export async function createDoctor(data: DoctorCreate): Promise<Doctor> {
  return request('/api/doctors', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}


// ==================== DEPARTMENTS ====================

export async function getDepartments(activeOnly?: boolean): Promise<Department[]> {
  const params = new URLSearchParams();
  if (activeOnly !== undefined) params.append('active_only', activeOnly.toString());
  const query = params.toString();
  return request(`/api/departments${query ? `?${query}` : ''}`);
}

export async function getDepartment(departmentId: string): Promise<Department> {
  return request(`/api/departments/${departmentId}`);
}

export async function createDepartment(data: DepartmentCreate): Promise<Department> {
  return request('/api/departments', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}


// ==================== APPOINTMENTS ====================

export interface AppointmentFilters {
  patient_id?: string;
  doctor_id?: string;
  department_id?: string;
  appointment_date?: string;
  status?: AppointmentStatus;
  limit?: number;
}

export async function getAppointments(filters?: AppointmentFilters): Promise<AppointmentWithDetails[]> {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined) params.append(key, value.toString());
    });
  }
  const query = params.toString();
  return request(`/api/appointments${query ? `?${query}` : ''}`);
}

export async function getAppointment(appointmentId: string): Promise<Appointment> {
  return request(`/api/appointments/${appointmentId}`);
}

export async function getAppointmentByReference(referenceNumber: string): Promise<Appointment> {
  return request(`/api/appointments/reference/${referenceNumber}`);
}

export async function createAppointment(data: AppointmentCreate): Promise<Appointment> {
  return request('/api/appointments', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateAppointment(appointmentId: string, data: AppointmentUpdate): Promise<Appointment> {
  return request(`/api/appointments/${appointmentId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteAppointment(appointmentId: string): Promise<void> {
  return request(`/api/appointments/${appointmentId}`, {
    method: 'DELETE',
  });
}


// ==================== AVAILABILITY ====================

export interface AvailabilityFilters {
  doctor_id?: string;
  department_id?: string;
  start_date?: string;
  end_date?: string;
}

export async function getAvailability(filters?: AvailabilityFilters): Promise<AvailabilitySlot[]> {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined) params.append(key, value.toString());
    });
  }
  const query = params.toString();
  return request(`/api/appointments/availability${query ? `?${query}` : ''}`);
}


// ==================== CHECK-IN ====================

export async function checkInPatient(data: CheckInRequest): Promise<CheckInResponse> {
  return request('/api/check-in', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}


// ==================== QUEUES ====================

export async function getQueues(departmentId?: string, activeOnly?: boolean): Promise<Queue[]> {
  const params = new URLSearchParams();
  if (departmentId) params.append('department_id', departmentId);
  if (activeOnly !== undefined) params.append('active_only', activeOnly.toString());
  const query = params.toString();
  return request(`/api/queues${query ? `?${query}` : ''}`);
}

export async function getQueue(queueId: string): Promise<Queue> {
  return request(`/api/queues/${queueId}`);
}

export async function getQueueStats(queueId: string): Promise<QueueStats> {
  return request(`/api/queues/${queueId}/stats`);
}

export async function callNextPatient(queueId: string): Promise<QueueEntry> {
  return request(`/api/queues/${queueId}/call-next`, {
    method: 'POST',
  });
}


// ==================== QUEUE ENTRIES ====================

export interface QueueEntryFilters {
  queue_id?: string;
  status?: QueueEntryStatus;
  include_completed?: boolean;
}

export async function getQueueEntries(filters?: QueueEntryFilters): Promise<QueueEntryWithDetails[]> {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined) params.append(key, value.toString());
    });
  }
  const query = params.toString();
  return request(`/api/queue-entries${query ? `?${query}` : ''}`);
}

export async function getQueueEntry(entryId: string): Promise<QueueEntry> {
  return request(`/api/queue-entries/${entryId}`);
}

export async function updateQueueEntry(entryId: string, data: QueueEntryUpdate): Promise<QueueEntry> {
  return request(`/api/queue-entries/${entryId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}


// ==================== USERS ====================

export async function getUsers(): Promise<User[]> {
  return request('/api/users');
}

export async function getUser(userId: string): Promise<User> {
  return request(`/api/users/${userId}`);
}


// ==================== DOCTOR SCHEDULES ====================

export async function getDoctorSchedules(doctorId?: string): Promise<DoctorSchedule[]> {
  const params = new URLSearchParams();
  if (doctorId) params.append('doctor_id', doctorId);
  const query = params.toString();
  return request(`/api/doctor-schedules${query ? `?${query}` : ''}`);
}

export async function createDoctorSchedule(data: DoctorScheduleCreate): Promise<DoctorSchedule> {
  return request('/api/doctor-schedules', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
