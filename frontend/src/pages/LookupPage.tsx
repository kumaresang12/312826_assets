import { useState } from 'react'
import { lookup_student_result } from '../api-client'
import type { StudentLookupRequest, StudentResultResponse } from '../types'

export default function LookupPage() {
  const [form, setForm] = useState<StudentLookupRequest>({ roll_number: '', date_of_birth: '' });
  const [result, setResult] = useState<StudentResultResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await lookup_student_result(form);
      setResult(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof StudentLookupRequest, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Result Lookup</h1>
        <p className="page-subtitle">Enter your roll number and date of birth to view your exam results</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Lookup Form</h2>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Roll Number</label>
              <input
                type="text"
                className="form-input"
                value={form.roll_number}
                onChange={(e) => handleChange('roll_number', e.target.value)}
                placeholder="Enter your roll number"
                minLength={6}
                maxLength={12}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input
                type="date"
                className="form-input"
                value={form.date_of_birth}
                onChange={(e) => handleChange('date_of_birth', e.target.value)}
                required
              />
            </div>
          </div>
          
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Searching...' : 'Search Results'}
          </button>
        </form>
      </div>

      {error && (
        <div className="card">
          <div style={{ color: 'var(--error-color)', fontWeight: 500 }}>
            {error}
          </div>
        </div>
      )}

      {result && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Result Found</h2>
          </div>
          
          <div style={{ marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              {result.name}
            </h3>
            <p style={{ color: 'var(--gray-600)' }}>Roll Number: {result.roll_number}</p>
          </div>

          <div className="result-scores">
            <div className="score-item">
              <div className="score-label">Physics</div>
              <div className="score-value">{result.physics_score}</div>
            </div>
            <div className="score-item">
              <div className="score-label">Chemistry</div>
              <div className="score-value">{result.chemistry_score}</div>
            </div>
            <div className="score-item">
              <div className="score-label">Biology</div>
              <div className="score-value">{result.biology_score}</div>
            </div>
            <div className="score-item total-score">
              <div className="score-label">Total Score</div>
              <div className="score-value">{result.total_score}/720</div>
            </div>
          </div>

          <div className="grid grid-2">
            <div>
              <div className="form-label">Percentile</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600 }}>{result.percentile}%</div>
            </div>
            <div>
              <div className="form-label">All India Rank</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600 }}>{result.all_india_rank}</div>
            </div>
            <div>
              <div className="form-label">State Rank</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600 }}>{result.state_rank}</div>
            </div>
            <div>
              <div className="form-label">Category Rank</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600 }}>{result.category_rank}</div>
            </div>
          </div>

          <div style={{ marginTop: '1rem' }}>
            <span 
              className={`status-badge ${result.qualification_status === 'QUALIFIED' 
                ? 'qualification-qualified' 
                : 'qualification-not-qualified'}`}
            >
              {result.qualification_status}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}