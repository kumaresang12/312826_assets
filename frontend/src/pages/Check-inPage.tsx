import { useState, useEffect } from 'react';
import { student_check_in, get_classes } from '../api-client';
import type { CheckInRequest, ClassResponse } from '../types';

export default function CheckInPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [form, setForm] = useState<CheckInRequest>({
    method: 'student_id',
    student_id: '',
    class_id: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.classes);
    } catch (error) {
      console.error('Failed to load classes:', error);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await student_check_in(form);
      setMessage(`Success! ${response.message}`);
      setMessageType('success');
      setForm(prev => ({
        ...prev,
        student_id: '',
        qr_code: ''
      }));
    } catch (error) {
      setMessage((error as Error).message);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleMethodChange = (method: 'student_id' | 'qr_code') => {
    setForm(prev => ({
      method,
      class_id: prev.class_id,
      student_id: method === 'student_id' ? prev.student_id : '',
      qr_code: method === 'qr_code' ? prev.qr_code : ''
    }));
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Check-In</h1>
      </div>

      <div className="check-in-container">
        <div className="card check-in-card">
          <div className="card-body">
            <div className="check-in-icon">
              📚
            </div>
            <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
              Welcome! Please check in to class
            </h2>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="label">Check-in Method</label>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="radio"
                      name="method"
                      checked={form.method === 'student_id'}
                      onChange={() => handleMethodChange('student_id')}
                    />
                    Student ID
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="radio"
                      name="method"
                      checked={form.method === 'qr_code'}
                      onChange={() => handleMethodChange('qr_code')}
                    />
                    QR Code
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label className="label">Class</label>
                <select
                  className="form-input"
                  value={form.class_id || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, class_id: e.target.value }))}
                >
                  <option value="">Select your class</option>
                  {classes.map(cls => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} - {cls.teacher_name}
                    </option>
                  ))}
                </select>
              </div>

              {form.method === 'student_id' && (
                <div className="form-group">
                  <label className="label">Student ID</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Enter your student ID"
                    value={form.student_id || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, student_id: e.target.value }))}
                    required
                    minLength={6}
                    maxLength={12}
                  />
                </div>
              )}

              {form.method === 'qr_code' && (
                <div className="form-group">
                  <label className="label">QR Code</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Scan QR code or enter manually"
                    value={form.qr_code || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, qr_code: e.target.value }))}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ marginTop: '0.5rem', width: '100%' }}
                    onClick={() => alert('QR Scanner would open here')}
                  >
                    📷 Scan QR Code
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || !form.class_id || (!form.student_id && !form.qr_code)}
                style={{ width: '100%', fontSize: '1.1rem', padding: '0.75rem' }}
              >
                {loading ? 'Checking in...' : 'Check In'}
              </button>
            </form>

            {message && (
              <div
                style={{
                  marginTop: '1.5rem',
                  padding: '1rem',
                  borderRadius: 'var(--border-radius)',
                  backgroundColor: messageType === 'success' ? 'var(--green-100)' : 'var(--red-100)',
                  color: messageType === 'success' ? 'var(--green-600)' : 'var(--red-600)',
                  textAlign: 'center',
                  fontWeight: '500'
                }}
              >
                {message}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}