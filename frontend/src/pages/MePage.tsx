import React, { useState, useEffect } from 'react';
import { get_current_user, get_employee } from '../api-client';
import type { UserResponse, EmployeeResponse } from '../types';

export default function MePage() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [employee, setEmployee] = useState<EmployeeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const userData = await get_current_user();
        setUser(userData);
        
        if (userData.role_id) {
          try {
            const employeeData = await get_employee(userData.id);
            setEmployee(employeeData);
          } catch {
            // User might not have an employee record
          }
        }
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="loading-skeleton" style={{ height: '200px', borderRadius: '0.5rem' }}></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="toast toast-error">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">User Information</h2>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">User ID</span>
              <span className="detail-value">{user?.id}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Email</span>
              <span className="detail-value">{user?.email}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Role ID</span>
              <span className="detail-value">{user?.role_id}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Created At</span>
              <span className="detail-value">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</span>
            </div>
          </div>
        </div>
      </div>

      {employee && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header">
            <h2 className="card-title">Employee Information</h2>
          </div>
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">Employee ID</span>
                <span className="detail-value">{employee.employee_id}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Full Name</span>
                <span className="detail-value">{employee.first_name} {employee.last_name}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Email</span>
                <span className="detail-value">{employee.email}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Phone</span>
                <span className="detail-value">{employee.phone || 'N/A'}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Department</span>
                <span className="detail-value">{employee.department?.name || 'N/A'}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Role</span>
                <span className="detail-value">{employee.role?.name || 'N/A'}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Status</span>
                <span className={`status-badge status-${employee.status.toLowerCase().replace('_', '-')}`}>
                  {employee.status}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Employment Type</span>
                <span className={`employment-badge employment-${employee.employment_type.toLowerCase().replace('_', '-')}`}>
                  {employee.employment_type}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}