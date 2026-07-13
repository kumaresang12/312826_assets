import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { register_student, get_institutions } from '../api-client';
import type { CreateStudentInput, Institution } from '../types';

export default function RegisterPage() {
  const [form, setForm] = useState<CreateStudentInput>({
    email: '',
    full_name: '',
    password: '',
    institution: '',
    student_id: ''
  });
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadInstitutions = async () => {
      try {
        const data = await get_institutions();
        setInstitutions(data);
      } catch (err) {
        setError((err as Error).message);
      }
    };

    loadInstitutions();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const student = await register_student(form);
      setToast('Registration successful! Please check your email for verification.');
      navigate(`/verify/${student.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Registration</h1>
        <p className="page-description">Create your student account to get started</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email *
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              className="form-input"
              required
              maxLength={255}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="full_name">
              Full Name *
            </label>
            <input
              type="text"
              id="full_name"
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              className="form-input"
              required
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password *
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              className="form-input"
              required
              minLength={8}
              maxLength={128}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="institution">
              Institution *
            </label>
            <select
              id="institution"
              name="institution"
              value={form.institution}
              onChange={handleChange}
              className="form-select"
              required
            >
              <option value="">Select an institution</option>
              {institutions.map(inst => (
                <option key={inst.code} value={inst.name}>
                  {inst.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="student_id">
              Student ID *
            </label>
            <input
              type="text"
              id="student_id"
              name="student_id"
              value={form.student_id}
              onChange={handleChange}
              className="form-input"
              required
              maxLength={50}
            />
          </div>

          {error && (
            <div className="form-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%' }}
          >
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>
      </div>

      {toast && (
        <div className="toast success">
          {toast}
        </div>
      )}
    </div>
  );
}