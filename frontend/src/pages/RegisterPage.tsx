import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register_student, get_courses } from '../api-client';
import type { StudentRegistrationRequest, CourseResponse } from '../types';
import { COURSE_CATEGORY_OPTIONS } from '../types';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [form, setForm] = useState<StudentRegistrationRequest>({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    date_of_birth: '',
    phone: '',
    course_id: '',
    terms_accepted: false
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [passwordRequirements, setPasswordRequirements] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false
  });

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    validatePassword(form.password);
  }, [form.password]);

  useEffect(() => {
    validateAge(form.date_of_birth);
  }, [form.date_of_birth]);

  const loadCourses = async () => {
    try {
      const data = await get_courses({ status: 'active' });
      setCourses(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const validatePassword = (password: string) => {
    setPasswordRequirements({
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password)
    });
  };

  const validateAge = (dateOfBirth: string) => {
    if (!dateOfBirth) return;
    
    const today = new Date();
    const birth = new Date(dateOfBirth);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }

    if (age < 16) {
      setErrors(prev => ({ ...prev, date_of_birth: 'You must be at least 16 years old to register' }));
    } else {
      setErrors(prev => {
        const { date_of_birth, ...rest } = prev;
        return rest;
      });
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!form.first_name.trim()) newErrors.first_name = 'First name is required';
    if (!form.last_name.trim()) newErrors.last_name = 'Last name is required';
    if (!form.email.trim()) newErrors.email = 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = 'Invalid email format';
    if (!form.password) newErrors.password = 'Password is required';
    if (!Object.values(passwordRequirements).every(req => req)) {
      newErrors.password = 'Password must meet all requirements';
    }
    if (!form.date_of_birth) newErrors.date_of_birth = 'Date of birth is required';
    if (!form.course_id) newErrors.course_id = 'Course selection is required';
    if (!form.terms_accepted) newErrors.terms_accepted = 'You must accept the terms and conditions';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await register_student(form);
      setToast('Registration successful! Please check your email for verification.');
      navigate('/verify-email');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (field: keyof StudentRegistrationRequest, value: string | boolean) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const { [field]: removed, ...rest } = prev;
        return rest;
      });
    }
  };

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'technology': return 'badge-purple';
      case 'business': return 'badge-blue';
      case 'design': return 'badge-pink';
      case 'marketing': return 'badge-green';
      default: return 'badge-gray';
    }
  };

  const getLevelBadgeClass = (level: string) => {
    switch (level) {
      case 'beginner': return 'badge-green';
      case 'intermediate': return 'badge-orange';
      case 'advanced': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  return (
    <div className="register-page">
      <div className="register-container">
        <div className="register-header">
          <h1 className="register-title">Join AJU</h1>
          <p className="register-subtitle">Start your learning journey today</p>
        </div>

        <div className="card">
          <div className="card-content">
            <form onSubmit={handleSubmit}>
              <div className="grid grid-2 gap-4">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => handleInputChange('first_name', e.target.value)}
                    onBlur={() => validateForm()}
                  />
                  {errors.first_name && <div className="form-error">{errors.first_name}</div>}
                </div>

                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => handleInputChange('last_name', e.target.value)}
                    onBlur={() => validateForm()}
                  />
                  {errors.last_name && <div className="form-error">{errors.last_name}</div>}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  onBlur={() => validateForm()}
                />
                {errors.email && <div className="form-error">{errors.email}</div>}
              </div>

              <div className="form-group">
                <label className="form-label">Password *</label>
                <input
                  type="password"
                  className="form-input"
                  value={form.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                />
                <div className="password-requirements">
                  <span className={`requirement ${passwordRequirements.length ? 'met' : ''}`}>
                    ✓ At least 8 characters
                  </span>
                  <span className={`requirement ${passwordRequirements.uppercase ? 'met' : ''}`}>
                    ✓ One uppercase letter
                  </span>
                  <span className={`requirement ${passwordRequirements.lowercase ? 'met' : ''}`}>
                    ✓ One lowercase letter
                  </span>
                  <span className={`requirement ${passwordRequirements.number ? 'met' : ''}`}>
                    ✓ One number
                  </span>
                </div>
                {errors.password && <div className="form-error">{errors.password}</div>}
              </div>

              <div className="grid grid-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.date_of_birth}
                    onChange={(e) => handleInputChange('date_of_birth', e.target.value)}
                    onBlur={() => validateForm()}
                  />
                  {errors.date_of_birth && <div className="age-error">{errors.date_of_birth}</div>}
                </div>

                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.phone || ''}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Select Course *</label>
                <select
                  className="form-select"
                  value={form.course_id}
                  onChange={(e) => handleInputChange('course_id', e.target.value)}
                >
                  <option value="">Choose a course...</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title} - {course.category} ({course.level})
                    </option>
                  ))}
                </select>
                {errors.course_id && <div className="form-error">{errors.course_id}</div>}

                {form.course_id && (
                  <div className="mt-4">
                    {courses
                      .filter(course => course.id === form.course_id)
                      .map(course => (
                        <div key={course.id} className="card">
                          <div className="card-content">
                            <h4>{course.title}</h4>
                            <div className="flex gap-2 mb-4">
                              <span className={`badge ${getCategoryBadgeClass(course.category)}`}>
                                {course.category}
                              </span>
                              <span className={`badge ${getLevelBadgeClass(course.level)}`}>
                                {course.level}
                              </span>
                            </div>
                            <p className="text-sm">{course.description}</p>
                            <div className="enrollment-progress">
                              <div className="enrollment-text">
                                {course.enrolled_count} of {course.max_students} enrolled
                              </div>
                              <div className="progress-bar">
                                <div 
                                  className="progress-fill" 
                                  style={{ width: `${(course.enrolled_count / course.max_students) * 100}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    }
                  </div>
                )}
              </div>

              <div className="form-group">
                <div className="form-checkbox-group">
                  <input
                    type="checkbox"
                    id="terms"
                    className="form-checkbox"
                    checked={form.terms_accepted}
                    onChange={(e) => handleInputChange('terms_accepted', e.target.checked)}
                  />
                  <label htmlFor="terms" className="form-label">
                    I accept the terms and conditions *
                  </label>
                </div>
                {errors.terms_accepted && <div className="form-error">{errors.terms_accepted}</div>}
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ width: '100%' }}
                disabled={submitting || loading}
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>

        <div className="login-link">
          Already have an account? <Link to="/login">Sign in here</Link>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successful') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}