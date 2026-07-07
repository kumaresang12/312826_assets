import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_student_cart, remove_cart_item, submit_enrollment } from '../api-client'
import type { CartResponse } from '../types'

export default function CartPage() {
  const navigate = useNavigate()
  const [cart, setCart] = useState<CartResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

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

  const handleRemoveItem = async (itemId: string) => {
    try {
      await remove_cart_item(itemId)
      await loadCart()
      setToast('Course removed from cart')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleSubmitEnrollment = async () => {
    if (!cart || cart.items.length === 0) return
    
    setSubmitting(true)
    try {
      await submit_enrollment()
      setToast('Enrollment submitted successfully')
      navigate('/enrollment-status')
    } catch (err) {
      setToast((err as Error).message)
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

  if (error) {
    return <div className="empty-state">{error}</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Enrollment Cart</h1>
        <p className="page-subtitle">Review your selected courses</p>
      </div>

      {cart && cart.items.length > 0 ? (
        <div className="card">
          <div className="card-body">
            <div style={{ marginBottom: 'var(--spacing-lg)' }}>
              {cart.items.map(item => (
                <div key={item.id} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: 'var(--spacing-md)',
                  borderBottom: '1px solid var(--color-gray-200)',
                  marginBottom: 'var(--spacing-sm)'
                }}>
                  <div>
                    <h3 style={{ marginBottom: 'var(--spacing-xs)' }}>
                      {item.course.code} - {item.course.title}
                    </h3>
                    <div style={{ color: 'var(--color-gray-600)', fontSize: '14px' }}>
                      Instructor: {item.course.instructor} | Credits: {item.course.credits}
                    </div>
                    <div style={{ color: 'var(--color-gray-500)', fontSize: '12px' }}>
                      Added: {new Date(item.added_at).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleRemoveItem(item.id)}
                  >
                    Remove
                  </button>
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
              <span style={{ fontWeight: 600 }}>Total Credits: {cart.total_credits}</span>
              <button
                className="btn btn-primary"
                onClick={handleSubmitEnrollment}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Submit Enrollment'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <h3>Your cart is empty</h3>
              <p>Browse available courses to add them to your cart.</p>
              <button 
                className="btn btn-primary"
                onClick={() => navigate('/courses')}
                style={{ marginTop: 'var(--spacing-md)' }}
              >
                Browse Courses
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: 'var(--spacing-sm)', border: 'none', background: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}