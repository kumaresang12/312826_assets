import { useState, useEffect } from 'react'
import { create_attendance_checkin, get_students, get_classes } from '../api-client'
import type { AttendanceCheckinRequest, StudentResponse, ClassResponse, AttendanceMethod } from '../types'
import { ATTENDANCE_METHOD_OPTIONS } from '../types'

export default function CheckinPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [selectedMethod, setSelectedMethod] = useState<AttendanceMethod>('qr_code')
  const [form, setForm] = useState<AttendanceCheckinRequest>({
    student_id: '',
    class_id: '',
    method: 'qr_code',
    location: '',
    device_info: '',
  })
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [scannerActive, setScannerActive] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      const [studentsRes, classesRes] = await Promise.all([
        get_students({ status: 'active' }),
        get_classes({ status: 'active' })
      ])
      setStudents(studentsRes.students)
      setClasses(classesRes.classes)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleMethodChange = (method: AttendanceMethod) => {
    setSelectedMethod(method)
    setForm({ ...form, method })
    setScannerActive(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.student_id || !form.class_id) {
      setToast('Please select both student and class')
      return
    }

    setLoading(true)
    try {
      await create_attendance_checkin(form)
      setToast('Check-in recorded successfully!')
      setForm({
        student_id: '',
        class_id: '',
        method: selectedMethod,
        location: '',
        device_info: '',
      })
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const startQRScanner = () => {
    setScannerActive(true)
    setToast('QR Scanner activated - point camera at QR code')
  }

  const startBiometricScan = () => {
    setToast('Biometric scanner activated - place finger on sensor')
  }

  return (
    <div>
      <div className="page-header">
        <h1>Check In</h1>
      </div>

      <div className="checkin-section">
        <h2 style={{ marginBottom: '24px' }}>Select Check-in Method</h2>
        
        <div className="checkin-methods">
          {ATTENDANCE_METHOD_OPTIONS.filter(method => method !== 'manual').map((method) => (
            <div
              key={method}
              className={`checkin-method ${selectedMethod === method ? 'active' : ''}`}
              onClick={() => handleMethodChange(method)}
            >
              <div className="checkin-icon">
                {method === 'qr_code' ? '📱' : '👆'}
              </div>
              <div className="checkin-method-title">
                {method === 'qr_code' ? 'QR Code' : 'Biometric'}
              </div>
              <div className="checkin-method-desc">
                {method === 'qr_code' 
                  ? 'Scan QR code to check in' 
                  : 'Use fingerprint to verify identity'
                }
              </div>
            </div>
          ))}
        </div>

        {selectedMethod === 'qr_code' && (
          <div className="qr-scanner-section">
            <div className={`qr-scanner ${scannerActive ? 'active' : ''}`}>
              <div className="scanner-placeholder">
                📷
              </div>
              <div style={{ marginBottom: '16px', color: 'var(--text-secondary)' }}>
                QR Code Scanner
              </div>
              <button 
                className="btn btn-primary"
                onClick={startQRScanner}
              >
                {scannerActive ? 'Scanning...' : 'Start Scanner'}
              </button>
            </div>
          </div>
        )}

        {selectedMethod === 'biometric' && (
          <div style={{ textAlign: 'center', margin: '24px 0' }}>
            <button 
              className="btn btn-primary btn-lg"
              onClick={startBiometricScan}
            >
              Start Biometric Scan
            </button>
          </div>
        )}
      </div>

      <div className="filters-section">
        <h3 style={{ marginBottom: '20px' }}>Manual Check-in</h3>
        <form onSubmit={handleSubmit}>
          <div className="checkin-form">
            <div className="form-group">
              <label className="form-label">Student *</label>
              <select
                className="form-select"
                value={form.student_id}
                onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                required
              >
                <option value="">Select student</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.first_name} {student.last_name} ({student.student_number})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Class *</label>
              <select
                className="form-select"
                value={form.class_id}
                onChange={(e) => setForm({ ...form, class_id: e.target.value })}
                required
              >
                <option value="">Select class</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.course_code})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Location</label>
              <input
                type="text"
                className="form-input"
                value={form.location || ''}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Room number or location"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Device Info</label>
              <input
                type="text"
                className="form-input"
                value={form.device_info || ''}
                onChange={(e) => setForm({ ...form, device_info: e.target.value })}
                placeholder="Device information"
              />
            </div>
          </div>

          <div style={{ textAlign: 'center', marginTop: '24px' }}>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Recording...' : 'Record Check-in'}
            </button>
          </div>
        </form>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}