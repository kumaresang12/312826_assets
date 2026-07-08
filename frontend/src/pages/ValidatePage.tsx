import { useState } from 'react'
import { validate_result_data } from '../api-client'
import type { ValidationResponse } from '../types'

export default function ValidatePage() {
  const [resultId, setResultId] = useState('');
  const [validating, setValidating] = useState(false);
  const [validation, setValidation] = useState<ValidationResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handleValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resultId) return;

    setValidating(true);
    try {
      const response = await validate_result_data(resultId);
      setValidation(response);
      setToast('Validation completed');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setValidating(false);
    }
  };

  const getValidationProgress = () => {
    if (!validation) return 0;
    if (validation.total_records === 0) return 0;
    return (validation.valid_records / validation.total_records) * 100;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validate Result Data</h1>
        <p className="page-subtitle">Validate uploaded CSV data for errors and compliance</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Run Validation</h2>
        </div>

        <form onSubmit={handleValidate}>
          <div className="form-group">
            <label className="form-label">Result Publication ID *</label>
            <input
              type="text"
              className="form-input"
              value={resultId}
              onChange={(e) => setResultId(e.target.value)}
              placeholder="Enter result publication UUID"
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={!resultId || validating}
          >
            {validating ? 'Validating...' : 'Start Validation'}
          </button>
        </form>
      </div>

      {validation && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Validation Results</h2>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <div className="form-label">Validation Progress</div>
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${getValidationProgress()}%` }}
              />
            </div>
            <small style={{ color: 'var(--gray-600)' }}>
              {validation.valid_records} of {validation.total_records} records valid
            </small>
          </div>

          <div className="grid grid-2">
            <div>
              <div className="form-label">Status</div>
              <span className={`status-badge ${validation.status === 'COMPLETED' ? 'status-published' : 
                validation.status === 'FAILED' ? 'status-unpublished' : 'status-scheduled'}`}>
                {validation.status}
              </span>
            </div>
            <div>
              <div className="form-label">Total Records</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600 }}>{validation.total_records}</div>
            </div>
            <div>
              <div className="form-label">Valid Records</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--success-color)' }}>
                {validation.valid_records}
              </div>
            </div>
            <div>
              <div className="form-label">Error Count</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--error-color)' }}>
                {validation.error_count}
              </div>
            </div>
          </div>

          {validation.status === 'COMPLETED' && validation.error_count === 0 && (
            <div style={{ 
              marginTop: '1rem', 
              padding: '1rem', 
              background: 'var(--success-color)', 
              color: 'white', 
              borderRadius: '0.5rem' 
            }}>
              ✓ All data validated successfully! Ready for publishing.
            </div>
          )}

          {validation.errors && validation.errors.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <h4 style={{ marginBottom: '1rem', color: 'var(--error-color)' }}>
                Validation Errors ({validation.errors.length})
              </h4>
              <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {validation.errors.map((error, index) => (
                  <div 
                    key={index} 
                    style={{ 
                      padding: '0.75rem', 
                      background: '#fef2f2', 
                      border: '1px solid #fecaca',
                      borderRadius: '0.375rem',
                      marginBottom: '0.5rem'
                    }}
                  >
                    <div style={{ fontWeight: 500 }}>
                      Row {error.row}
                      {error.column && ` - Column: ${error.column}`}
                    </div>
                    <div style={{ color: 'var(--error-color)', marginTop: '0.25rem' }}>
                      {error.message}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('completed') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}