import React, { useState, useEffect } from 'react';
import { get_daily_summary, get_classes } from '../api-client';
import type { DailySummaryResponse, DailySummaryParams, ClassResponse } from '../types';

export default function DailySummaryPage() {
  const [summary, setSummary] = useState<DailySummaryResponse | null>(null);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DailySummaryParams>({
    date: new Date().toISOString().split('T')[0]
  });

  const loadSummary = async (params: DailySummaryParams) => {
    try {
      setLoading(true);
      const data = await get_daily_summary(params);
      setSummary(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.items);
    } catch (err) {
      console.error('Failed to load classes:', err);
    }
  };

  useEffect(() => {
    loadSummary(filters);
  }, [filters]);

  useEffect(() => {
    loadClasses();
  }, []);

  const getClassName = (classId: string) => {
    const cls = classes.find(c => c.id === classId);
    return cls ? cls.name : 'Unknown Class';
  };

  if (loading) {
    return <div className="loading">Loading daily summary...</div>;
  }

  if (error) {
    return (
      <div className="page-header">
        <div className="toast toast-error">Error: {error}</div>
      </div>
    );
  }

  if (!summary) {
    return <div className="empty-state">No summary data found for this date</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Daily Attendance Summary</h1>
        <p className="page-subtitle">Overview of attendance for {new Date(summary.date).toLocaleDateString()}</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.date}
            onChange={(e) => setFilters({ ...filters, date: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Class</label>
          <select
            className="form-select"
            value={filters.class_id || ''}
            onChange={(e) => {
              const class_id = e.target.value;
              setFilters({ ...filters, class_id: class_id || undefined });
            }}
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-number">{summary.total_students}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-number" style={{ color: 'var(--success-color)' }}>
            {summary.present}
          </div>
          <div className="stat-label">Present</div>
        </div>
        <div className="stat-card">
          <div className="stat-number" style={{ color: 'var(--error-color)' }}>
            {summary.absent}
          </div>
          <div className="stat-label">Absent</div>
        </div>
        <div className="stat-card">
          <div className="stat-number" style={{ color: 'var(--warning-color)' }}>
            {summary.tardy}
          </div>
          <div className="stat-label">Tardy</div>
        </div>
        <div className="stat-card">
          <div className="stat-number" style={{ color: 'var(--primary-color)' }}>
            {summary.excused}
          </div>
          <div className="stat-label">Excused</div>
        </div>
        <div className="stat-card">
          <div className="stat-number" style={{ color: 'var(--gray-500)' }}>
            {summary.not_marked}
          </div>
          <div className="stat-label">Not Marked</div>
        </div>
      </div>

      {summary.classes && summary.classes.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Class Status</h2>
          </div>
          <div className="card-content">
            <div style={{ display: 'grid', gap: '1rem' }}>
              {summary.classes.map((cls) => (
                <div key={cls.class_id} className="card">
                  <div className="card-content">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h4>{cls.class_name}</h4>
                      </div>
                      <div>
                        <span className={`pill ${cls.submitted ? 'pill-present' : 'pill-not-marked'}`}>
                          {cls.submitted ? 'Submitted' : 'Pending'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
        <button className="btn btn-secondary">
          Export PDF
        </button>
        <button className="btn btn-secondary">
          Export CSV
        </button>
      </div>
    </div>
  );
}