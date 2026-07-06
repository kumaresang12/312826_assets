import React, { useState, useEffect } from 'react';
import { create_checkin, checkout_student, get_current_status } from '../api-client';
import type { CheckinRequest, CurrentStatusResponse } from '../types';

export default function CheckoutPage() {
  const [currentStudent, setCurrentStudent] = useState<any>(null);
  const [currentStatus, setCurrentStatus] = useState<CurrentStatusResponse | null>(null);
  const [checkinForm, setCheckinForm] = useState<CheckinRequest>({ student_id: '', location: '' });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const studentData = localStorage.getItem('current_student');
    if (studentData) {
      const student = JSON.parse(studentData);
      setCurrentStudent(student);
      setCheckinForm({ ...checkinForm, student_id: student.id });
      checkCurrentStatus(student.id);
    }
  }, []);

  const checkCurrentStatus = async (studentId: string) => {
    try {
      const statusList = await get_current_status();
      const myStatus = statusList.find(s => s.student.id === studentId);
      setCurrentStatus(myStatus || null);
    } catch (err) {
      console.error('Error checking status:', err);
    }
  };

  const handleCheckin = async () => {
    setLoading(true);
    try {
      await create_checkin(checkinForm);
      setToast('Checked in successfully!');
      await checkCurrentStatus(currentStudent.id);
      setCheckinForm({ ...checkinForm, location: '' });
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async () => {
    if (!currentStatus) return;
    
    setLoading(true);
    try {
      await checkout_student(currentStatus.student.id);
      setToast('Checked out successfully!');
      setCurrentStatus(null);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (!currentStudent) {
    return (
      <div className="card">
        <p>Please log in to use the check-in/checkout feature.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quick Check-In/Out</h1>
        <p className="page-subtitle">Manage your attendance</p>
      </div>

      <div className="card">
        <h3 className="card-title">Welcome, {currentStudent.first_name} {currentStudent.last_name}</h3>
        
        {currentStatus ? (
          <div>
            <p>You are currently checked in since: {new Date(currentStatus.checkin_time).toLocaleString()}</p>
            <p>Duration: {currentStatus.duration_minutes} minutes</p>
            <button 
              className="btn btn-danger"
              onClick={handleCheckout}
              disabled={loading}
            >
              {loading ? 'Checking out...' : 'Check Out'}
            </button>
          </div>
        ) : (
          <div>
            <p>You are currently not checked in.</p>
            <div className="form-group">
              <label className="form-label">Location (optional)</label>
              <input
                type="text"
                className="form-input"
                value={checkinForm.location || ''}
                onChange={(e) => setCheckinForm({ ...checkinForm, location: e.target.value })}
                placeholder="Enter your location"
              />
            </div>
            <button 
              className="btn btn-success"
              onClick={handleCheckin}
              disabled={loading}
            >
              {loading ? 'Checking in...' : 'Check In'}
            </button>
          </div>
        )}
      </div>

      {toast && (
        <div className="toast">
          {toast}
          <button
            style={{ marginLeft: '1rem', background: 'none', border: 'none', color: 'white' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}