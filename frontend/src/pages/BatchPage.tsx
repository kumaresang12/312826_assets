import { useState } from 'react';
import { batch_enroll } from '../api-client';
import type { EnrollmentRequest, BatchEnrollResponse } from '../types';

export function BatchPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentRequest[]>([]);
  const [result, setResult] = useState<BatchEnrollResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addEnrollment = () => {
    setEnrollments(prev => [...prev, {
      employee_id: '',
      course_id: '',
      assigned_date: new Date().toISOString().split('T')[0],
      due_date: '',
    }]);
  };

  const removeEnrollment = (index: number) => {
    setEnrollments(prev => prev.filter((_, i) => i !== index));
  };

  const updateEnrollment = (index: number, field: keyof EnrollmentRequest, value: string) => {
    setEnrollments(prev => prev.map((enrollment, i) => 
      i === index ? { ...enrollment, [field]: value } : enrollment
    ));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enrollments.length === 0) return;

    setLoading(true);
    setError(null);
    try {
      const response = await batch_enroll(enrollments);
      setResult(response);
      setEnrollments([]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Batch Enrollment</h1>
        <button onClick={addEnrollment} className="btn btn-primary">
          + Add Enrollment
        </button>
      </div>

      {result && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div className="card-header">
            <h3 className="card-title">Batch Results</h3>
          </div>
          <div className="card-body">
            <p><strong>Successful:</strong> {result.successful}</p>
            <p><strong>Failed:</strong> {result.failed}</p>
            {result.errors.length > 0 && (
              <div>
                <h4>Errors:</h4>
                <ul>
                  {result.errors.map((error, index) => (
                    <li key={index}>
                      Row {error.index + 1}: {error.error}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {enrollments.map((enrollment, index) => (
          <div key={index} className="card" style={{ marginBottom: '1rem' }}>
            <div className="card-header">
              <h4 className="card-title">Enrollment {index + 1}</h4>
              <button
                type="button"
                onClick={() => removeEnrollment(index)}
                className="btn btn-sm btn-danger"
              >
                Remove
              </button>
            </div>
            <div className="card-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Employee ID *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={enrollment.employee_id}
                    onChange={(e) => updateEnrollment(index, 'employee_id', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Course ID *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={enrollment.course_id}
                    onChange={(e) => updateEnrollment(index, 'course_id', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={enrollment.assigned_date}
                    onChange={(e) => updateEnrollment(index, 'assigned_date', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={enrollment.due_date}
                    onChange={(e) => updateEnrollment(index, 'due_date', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}

        {enrollments.length > 0 && (
          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? 'Processing...' : 'Submit Batch'}
          </button>
        )}
      </form>

      {error && <div className="error-message">Error: {error}</div>}
    </div>
  );
}