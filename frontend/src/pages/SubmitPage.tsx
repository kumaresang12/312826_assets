import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_student_cart, submit_enrollment } from '../api-client'
import type { CartResponse } from '../types'

export default function SubmitPage() {
  const navigate = useNavigate()
  const [cart, setCart] = useState<CartResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadCart()
  }, [])

  const loadCart = async () => {
    try {
      const data = await get_student_cart()
      setCart(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!cart || cart.items.length === 0) return

    setSubmitting(true)
    try {
      await submit_enrollment()
      navigate('/enrollment-status')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="empty-state">
        <h2>No courses in cart</h2>
        <p>Add some courses to your cart before submitting enrollment.</p>
        <button 
          className="btn btn-primary"
          onClick={() => navigate('/courses')}
          style={{ marginTop: 'var(--spacing-md)' }}
        >
          Browse Courses
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Submit Enrollment</h1>
        <p className="page-subtitle">Review and submit your course enrollment</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Enrollment Summary</h2>
        </div>
        <div className="card-body">
          <div style={{ marginBottom: 'var(--spacing-lg)' }}>
            <h3 style={{ marginBottom: 'var(--spacing-md)' }}>Selected Courses</h3>
            {cart.items.map(item => (
              <div key={item.id} style={{ 
                padding: 'var(--spacing-md)',
                border: '1px solid var(--color-gray-200)',
                borderRadius: 'var(--border-radius)',
                marginBottom: 'var(--spacing-sm)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ marginBottom: 'var(--spacing-xs)' }}>
                      {item.course.code} - {item.course.title}
                    </h4>
                    <div style={{ color: 'var(--color-gray-600)', fontSize: '14px' }}>
                      Instructor: {item.course.instructor}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 600 }}>{item.course.credits} credits</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            padding: 'var(--spacing-md)',
            backgroundColor: 'var(--color-gray-50)',
            borderRadius: 'var(--border-radius)',
            marginBottom: 'var(--spacing-lg)'
          }}>
            <span style={{ fontSize: '18px', fontWeight: 600 }}>
              Total Credits: {cart.total_credits}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 'var(--spacing-sm)', justifyContent: 'flex-end' }}>
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/cart')}
            >
              Back to Cart
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Enrollment'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div style={{
          padding: 'var(--spacing-md)',
          backgroundColor: 'var(--color-danger)',
          color: 'var(--color-white)',
          borderRadius: 'var(--border-radius)',
          marginTop: 'var(--spacing-md)'
        }}>
          {error}
        </div>
      )}
    </div>
  )
}