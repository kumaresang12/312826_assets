import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_admin_session, validate_import, bulk_import_locations } from '../api-client';
import type { BulkImportRequest, ImportValidationResponse } from '../types';
import { FORMAT_OPTIONS } from '../types';
export default function BulkImportPage() {
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [data, setData] = useState('');
  const [validation, setValidation] = useState<ImportValidationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const checkSession = async () => {
      try {
        const session = await get_admin_session();
        setAuthenticated(session.authenticated);
        if (!session.authenticated) {
          navigate('/admin');
        }
      } catch {
        navigate('/admin');
      } finally {
        setChecking(false);
      }
    };
    checkSession();
  }, [navigate]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleValidate = async () => {
    if (!data.trim()) {
      setError('Please enter data to validate');
      return;
    }
    setLoading(true);
    setError(null);
    setValidation(null);
    try {
      const request: BulkImportRequest = { format, data };
      const result = await validate_import(request);
      setValidation(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleImport = async () => {
    if (!data.trim()) {
      setError('Please enter data to import');
      return;
    }
    setImporting(true);
    setError(null);
    try {
      const request: BulkImportRequest = { format, data };
      const result = await bulk_import_locations(request);
      setToast(`Imported ${result.imported_count} locations, skipped ${result.skipped_count}`);
      setData('');
      setValidation(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setImporting(false);
    }
  };
  if (checking) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}><span className="loading-spinner"></span></div>;
  }
  if (!authenticated) {
    return null;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bulk Import</h1>
        <p className="page-subtitle">Import multiple locations from CSV or JSON data</p>
      </div>
      <div className="card">
        <div className="input-group">
          <label className="input-label input-required">Format</label>
          <select className="input select" value={format} onChange={(e) => setFormat(e.target.value as 'csv' | 'json')}>
            {FORMAT_OPTIONS.map((f) => (
              <option key={f} value={f}>{f.toUpperCase()}</option>
            ))}
          </select>
        </div>
        <div className="input-group">
          <label className="input-label input-required">Data</label>
          <textarea
            className="input textarea"
            placeholder={format === 'csv' ? 'city,timezone,label\nNew York,America/New_York,HQ\nLondon,Europe/London,' : '[{"city":"New York","timezone":"America/New_York","label":"HQ"}]'}
            value={data}
            onChange={(e) => setData(e.target.value)}
            rows={8}
          />
        </div>
        {error && <div className="error-message">{error}</div>}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={handleValidate} disabled={loading}>
            {loading ? <span className="loading-spinner"></span> : null} Validate
          </button>
          <button className="btn btn-primary" onClick={handleImport} disabled={importing || !data.trim()}>
            {importing ? <span className="loading-spinner"></span> : null} Import
          </button>
        </div>
        {validation && (
          <div className="validation-preview">
            <div style={{ marginBottom: '0.75rem' }}>
              <span className={`badge ${validation.valid ? 'badge-success' : 'badge-danger'}`}>
                {validation.valid ? 'Valid' : 'Has Errors'}
              </span>
              <span style={{ marginLeft: '1rem', fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                {validation.valid_rows} valid / {validation.total_rows} total rows
              </span>
            </div>
            {validation.preview.length > 0 && (
              <div style={{ marginBottom: '0.75rem' }}>
                <strong style={{ fontSize: '0.875rem' }}>Preview (first 5):</strong>
                <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem', fontSize: '0.8125rem' }}>
                  {validation.preview.slice(0, 5).map((item, i) => (
                    <li key={i}>{item.city} - {item.timezone} {item.label && `(${item.label})`}</li>
                  ))}
                </ul>
              </div>
            )}
            {validation.errors.length > 0 && (
              <div className="validation-errors">
                <strong style={{ fontSize: '0.875rem', color: 'var(--danger)' }}>Errors:</strong>
                {validation.errors.map((err, i) => (
                  <div key={i} className="validation-error-item">
                    Row {err.row}: {err.field} - {err.message}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}