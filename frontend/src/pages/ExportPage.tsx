import React, { useState } from 'react';
import { export_expenses } from '../api-client';
import type { ExpenseStatus } from '../types';
import { EXPENSE_STATUS_OPTIONS } from '../types';

export default function ExportPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    status: '',
    start_date: '',
    end_date: '',
    employee_id: ''
  });

  const handleExport = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const exportParams = {
        status: filters.status || undefined,
        start_date: filters.start_date || undefined,
        end_date: filters.end_date || undefined,
        employee_id: filters.employee_id || undefined
      };
      
      const csvData = await export_expenses(exportParams);
      
      // Create and trigger download
      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `expenses-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      setToast('Export completed successfully');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Export Expenses</h2>
      
      {error && <div className="error">{error}</div>}
      
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="form-select"
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {EXPENSE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input 
            type="date"
            className="form-input"
            value={filters.start_date}
            onChange={(e) => handleFilterChange('start_date', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input 
            type="date"
            className="form-input"
            value={filters.end_date}
            onChange={(e) => handleFilterChange('end_date', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Employee ID</label>
          <input 
            type="text"
            className="form-input"
            value={filters.employee_id}
            onChange={(e) => handleFilterChange('employee_id', e.target.value)}
            placeholder="Optional employee filter"
          />
        </div>
      </div>

      <div style={{ marginTop: '24px' }}>
        <button 
          className="btn btn-primary"
          onClick={handleExport}
          disabled={loading}
        >
          {loading ? 'Exporting...' : 'Export to CSV'}
        </button>
      </div>

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}