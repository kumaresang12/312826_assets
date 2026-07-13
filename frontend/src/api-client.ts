import type { 
  EmployeeRequest, EmployeeResponse, EmployeeListParams, EmployeeListResponse,
  DepartmentRequest, DepartmentResponse,
  RoleRequest, RoleResponse, RoleListParams,
  AuditLogListParams, AuditLogListResponse,
  LoginRequest, LoginResponse, RegisterRequest, UserResponse,
  HealthResponse, ExportParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_user(data: RegisterRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/me`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { 
      v.forEach(item => q.append(k, String(item))); 
    } else { 
      q.set(k, String(v)); 
    }
  });
  const res = await fetch(`${BASE}/api/v1/employees?${q}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_employee(data: EmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employee(id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_employee(id: string, data: EmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_employee(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function export_employees(params: ExportParams = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/employees/export?${q}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_departments(): Promise<DepartmentResponse[]> {
  const res = await fetch(`${BASE}/api/v1/departments`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_department(data: DepartmentRequest): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_department(id: string): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_department(id: string, data: DepartmentRequest): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_department(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_roles(params: RoleListParams = {}): Promise<RoleResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/roles?${q}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_role(data: RoleRequest): Promise<RoleResponse> {
  const res = await fetch(`${BASE}/api/v1/roles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_role(id: string): Promise<RoleResponse> {
  const res = await fetch(`${BASE}/api/v1/roles/${id}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_role(id: string, data: RoleRequest): Promise<RoleResponse> {
  const res = await fetch(`${BASE}/api/v1/roles/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_role(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/roles/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}