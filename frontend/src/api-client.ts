export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

import type {
  HealthResponse,
  CustomerListResponse,
  CustomerListParams,
  CustomerResponse,
  CustomerCreateRequest,
  CustomerUpdateRequest,
  EmailVerificationRequest,
  EmailVerificationResponse,
  ResendVerificationRequest,
  ResendVerificationResponse,
  NotificationListResponse,
  NotificationListParams,
  NotificationResponse,
  AuditLogListResponse,
  AuditLogListParams
} from './types'

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function get_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return
    q.set(k, String(v))
  })
  const res = await fetch(`${BASE}/api/v1/customers?${q}`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function create_customer(data: CustomerCreateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function get_customer(id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function update_customer(id: string, data: CustomerUpdateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function delete_customer(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`, {
    method: 'DELETE'
  })
  if (!res.ok) throw new Error(await res.text())
}

export async function verify_email(data: EmailVerificationRequest): Promise<EmailVerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function resend_verification(data: ResendVerificationRequest): Promise<ResendVerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/resend-verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function get_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return
    q.set(k, String(v))
  })
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function retry_notification(id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${id}/retry`, {
    method: 'POST'
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return
    q.set(k, String(v))
  })
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}