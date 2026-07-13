import React, { useState, useEffect } from 'react';
import { export_employees, get_departments } from '../api-client';
import type { DepartmentResponse } from '../types';
import { STATUS_OPTIONS } from '../types';

export default function ExportPage() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [filters, setFilters] = useState({
    department_id: '',
    status: ''
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    try {
      const data = await get_departments();
      setDepartments(data);
    } catch (err) {
      console.error('Failed to load departments:', err);
    }
  };

  const handleExport = async () => {
    setLoading(true);
    try {
      const exportParams = {
        ...(filters.department_id && { department_id: filters.department_id }),
        ...(filters.status && { status: filters.status })
      };
      
      const csv = await export_employees(exportParams);
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `employees_export_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setToast('Export completed successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export Employees</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Export Options</h2>
        </div>
        <div className="card-body">
          <div className="form-grid" style={{ maxWidth: '600px' }}>
            <div className="form-group">
              <label className="form-label">Department Filter (Optional)</label>
              <select
                className="form-select"
                value={filters.department_id}
                onChange={(e) => setFilters({ ...filters, department_id: e.target.value })}
              >
                <option value="">All Departments</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Status Filter (Optional)</label>
              <select
                className="form-select"
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
            <button
              onClick={handleExport}
              disabled={loading}
              className="btn btn-primary"
            >
              {loading ? (
                <>
                  <div className="spinner"></div>
                  Exporting...
                </>
              ) : (
                'Export to CSV'
              )}
            </button>
          </div>

          <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: 'var(--gray-50)', borderRadius: '0.5rem' }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem' }}>Export Information</h3>
            <ul style={{ fontSize: '0.875rem', color: 'var(--gray-600)', paddingLeft: '1.25rem' }}>
              <li>The export will include all employee data based on your filters</li>
              <li>File format: CSV (Comma Separated Values)</li>
              <li>The file will be automatically downloaded to your device</li>
              <li>If no filters are selected, all employees will be exported</li>
            </ul>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}