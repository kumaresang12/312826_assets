import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_student_cohort, get_cohort_courses, get_student_cart, add_cart_item, remove_cart_item } from '../api-client'
import type { CourseResponse, CohortResponse, CartResponse } from '../types'

export default function CoursesPage() {
  const navigate = useNavigate()
  const [cohort, setCohort] = useState<CohortResponse | null>(null)
  const [courses, setCourses] = useState<CourseResponse[]>([])
  const [cart, setCart] = useState<CartResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [instructorFilter, setInstructorFilter] = useState('')
  const [creditsFilter, setCreditsFilter] = useState<number[]>([])
  const [addingToCart, setAddingToCart] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [cohortData, cartData] = await Promise.all([
        get_student_cohort(),
        get_student_cart()
      ])
      setCohort(cohortData)
      setCart(cartData)
      
      const coursesData = await get_cohort_courses(cohortData.id)
      setCourses(coursesData.courses)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleAddToCart = async (courseId: string) => {
    setAddingToCart(courseId)
    try {
      await add_cart_item({ course_id: courseId })
      const updatedCart = await get_student_cart()
      setCart(updatedCart)
      setToast('Course added to cart')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setAddingToCart(null)
    }
  }

  const handleRemoveFromCart = async (itemId: string) => {
    try {
      await remove_cart_item(itemId)
      const updatedCart = await get_student_cart()
      setCart(updatedCart)
      setToast('Course removed from cart')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleCreditsFilter = (credits: number) => {
    setCreditsFilter(prev => 
      prev.includes(credits) 
        ? prev.filter(c => c !== credits)
        : [...prev, credits]
    )
  }

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.code.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesInstructor = !instructorFilter || course.instructor.toLowerCase().includes(instructorFilter.toLowerCase())
    const matchesCredits = creditsFilter.length === 0 || creditsFilter.includes(course.credits)
    
    return matchesSearch && matchesInstructor && matchesCredits
  })

  const instructors = Array.from(new Set(courses.map(c => c.instructor)))
  const allCredits = Array.from(new Set(courses.map(c => c.credits))).sort()
  const cartCourseIds = cart?.items.map(item => item.course.id) || []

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
    <div style={{ display: 'flex', gap: 'var(--spacing-lg)' }}>
      <div style={{ flex: 1 }}>
        <div className="page-header">
          <h1 className="page-title">Available Courses</h1>
          {cohort && (
            <p className="page-subtitle">Cohort: {cohort.name}</p>
          )}
        </div>

        <div className="filters">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Instructor</label>
            <select
              className="form-select"
              value={instructorFilter}
              onChange={(e) => setInstructorFilter(e.target.value)}
            >
              <option value="">All Instructors</option>
              {instructors.map(instructor => (
                <option key={instructor} value={instructor}>{instructor}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Credits</label>
            <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
              {allCredits.map(credits => (
                <label key={credits} style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)' }}>
                  <input
                    type="checkbox"
                    checked={creditsFilter.includes(credits)}
                    onChange={() => handleCreditsFilter(credits)}
                  />
                  {credits}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 'var(--spacing-md)' }}>
          {filteredCourses.map(course => (
            <div key={course.id} className="course-card">
              <div className="course-header">
                <div>
                  <div className="course-code">{course.code}</div>
                  <div className="course-title">{course.title}</div>
                </div>
                <button
                  className={`btn ${cartCourseIds.includes(course.id) ? 'btn-secondary' : 'btn-primary'}`}
                  onClick={() => handleAddToCart(course.id)}
                  disabled={cartCourseIds.includes(course.id) || addingToCart === course.id}
                >
                  {addingToCart === course.id ? 'Adding...' : 
                   cartCourseIds.includes(course.id) ? 'In Cart' : 'Add to Cart'}
                </button>
              </div>
              <div className="course-meta">
                <span>Instructor: {course.instructor}</span>
                <span>Credits: {course.credits}</span>
                <span>Capacity: {course.capacity}</span>
              </div>
              <p style={{ color: 'var(--color-gray-600)' }}>{course.description}</p>
            </div>
          ))}
        </div>

        {filteredCourses.length === 0 && (
          <div className="empty-state">
            No courses found. Try adjusting your filters.
          </div>
        )}
      </div>

      <div className="cart-sidebar">
        <div className="cart-header">
          <h3>Enrollment Cart</h3>
        </div>
        
        {cart && cart.items.length > 0 ? (
          <>
            <div style={{ marginBottom: 'var(--spacing-md)' }}>
              {cart.items.map(item => (
                <div key={item.id} className="cart-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{item.course.code}</div>
                      <div style={{ fontSize: '14px', color: 'var(--color-gray-600)' }}>
                        {item.course.title}
                      </div>
                      <div style={{ fontSize: '14px', color: 'var(--color-gray-600)' }}>
                        {item.course.credits} credits
                      </div>
                    </div>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleRemoveFromCart(item.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="cart-total">
              Total Credits: {cart.total_credits}
            </div>
            
            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => navigate('/submit-enrollment')}
            >
              Submit Enrollment
            </button>
          </>
        ) : (
          <div className="empty-state">
            Your cart is empty
          </div>
        )}
      </div>

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: 'var(--spacing-sm)', border: 'none', background: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}