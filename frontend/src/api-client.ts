import type { 
  AuthResponse, 
  UserResponse, 
  EmployeeResponse, 
  EmployeeListResponse, 
  EmployeeListParams,
  CreateEmployeeRequest, 
  UpdateEmployeeRequest,
  DepartmentResponse, 
  DepartmentListParams,
  CreateDepartmentRequest, 
  UpdateDepartmentRequest,
  RoleResponse, 
  RoleListParams,
  CreateRoleRequest, 
  UpdateRoleRequest,
  AuditLogListResponse, 
  AuditLogListParams 
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_user(data: { email: string; password: string; role: string }): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(data: { email: string; password: string }): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/me`);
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
  const res = await fetch(`${BASE}/api/v1/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_employee(data: CreateEmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employee(id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_employee(id: string, data: UpdateEmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_employee(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function export_employees(params: { department_id?: string; status?: string } = {}): Promise<string> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/employees/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.text();
}

export async function get_departments(params: DepartmentListParams = {}): Promise<DepartmentResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/departments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_department(data: CreateDepartmentRequest): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_department(id: string): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_department(id: string, data: UpdateDepartmentRequest): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_department(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_roles(params: RoleListParams = {}): Promise<RoleResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/roles?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_role(data: CreateRoleRequest): Promise<RoleResponse> {
  const res = await fetch(`${BASE}/api/v1/roles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_role(id: string): Promise<RoleResponse> {
  const res = await fetch(`${BASE}/api/v1/roles/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_role(id: string, data: UpdateRoleRequest): Promise<RoleResponse> {
  const res = await fetch(`${BASE}/api/v1/roles/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_role(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/roles/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}