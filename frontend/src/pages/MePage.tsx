import React, { useState, useEffect } from 'react';
import { get_current_teacher } from '../api-client';
import type { TeacherResponse } from '../types';

export default function MePage() {
  const [teacher, setTeacher] = useState<TeacherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await get_current_teacher();
        setTeacher(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  if (loading) {
    return <div className="loading">Loading profile...</div>;
  }

  if (error) {
    return (
      <div className="page-header">
        <div className="toast toast-error">Error: {error}</div>
      </div>
    );
  }

  if (!teacher) {
    return <div className="empty-state">No profile data found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
        <p className="page-subtitle">Teacher account information</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Account Details</h2>
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label className="form-label">First Name</label>
              <p>{teacher.first_name}</p>
            </div>
            <div>
              <label className="form-label">Last Name</label>
              <p>{teacher.last_name}</p>
            </div>
            <div>
              <label className="form-label">Username</label>
              <p>{teacher.username}</p>
            </div>
            <div>
              <label className="form-label">Email</label>
              <p>{teacher.email}</p>
            </div>
            <div>
              <label className="form-label">Role</label>
              <p className={`pill pill-${teacher.role}`}>{teacher.role}</p>
            </div>
            <div>
              <label className="form-label">Member Since</label>
              <p>{new Date(teacher.created_at).toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}