import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_attendance_summary, get_at_risk_students } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AttendanceSummaryResponse, AtRiskStudentsResponse, AtRiskStudentItem } from '../types';
export default function AnalyticsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'summary');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summaryData, setSummaryData] = useState<any[]>([]);
  const [atRiskData, setAtRiskData] = useState<AtRiskStudentItem[]>([]);
  const [atRiskTotal, setAtRiskTotal] = useState(0);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    dateFilters: true,
    classFilters: false,
    programFilters: false
  });
  const [filters, setFilters] = useState({
    date_from: '',
    date_to: '',
    class_id: '',
    program: '',
    group_by: 'class' as 'class' | 'student' | 'program' | 'date',
    threshold: 75,
    page: 1,
    page_size: 20
  });
  const loadSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_attendance_summary(
        filters.group_by,
        filters.class_id || undefined,
        undefined,
        filters.program || undefined,
        filters.date_from || undefined,
        filters.date_to || undefined
      );
      setSummaryData(response.summary);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadAtRisk = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_at_risk_students(
        filters.threshold,
        filters.class_id || undefined,
        filters.program || undefined,
        'risk_score',
        filters.page,
        filters.page_size
      );
      setAtRiskData(response.items);
      setAtRiskTotal(response.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (activeTab === 'summary') {
      loadSummary();
    } else if (activeTab === 'at-risk') {
      loadAtRisk();
    }
  }, [activeTab, filters]);
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };
  const toggleSection = (section: string) => {
    setOpenSections({ ...openSections, [section]: !openSections[section] });
  };
  const summaryColumns: Column<any>[] = [
    { key: 'name', header: 'Name' },
    { key: 'total_sessions', header: 'Total Sessions' },
    { key: 'present_count', header: 'Present' },
    { key: 'absent_count', header: 'Absent' },
    { key: 'late_count', header: 'Late' },
    {
      key: 'attendance_percentage',
      header: 'Attendance Rate',
      render: (value) => <span style={{ fontWeight: 600 }}>{Number(value).toFixed(1)}%</span>
    }
  ];
  const atRiskColumns: Column<AtRiskStudentItem>[] = [
    { key: 'student_name', header: 'Student Name' },
    { key: 'program', header: 'Program' },
    {
      key: 'attendance_percentage',
      header: 'Attendance Rate',
      render: (value) => (
        <span style={{ fontWeight: 600, color: Number(value) < 75 ? 'var(--color-error)' : 'var(--color-text-primary)' }}>
          {Number(value).toFixed(1)}%
        </span>
      )
    },
    {
      key: 'risk_score',
      header: 'Risk Score',
      render: (value) => <span className="badge">{Number(value).toFixed(1)}</span>
    },
    {
      key: 'student_id',
      header: 'Actions',
      render: (_, row) => (
        <button className="icon-button ghost" onClick={() => window.location.href = `/students/${row.student_id}`}>
          View Details
        </button>
      )
    }
  ];
  return (
    <div>
      <h1 className="page-title">Analytics</h1>
      <div className="tabs">
        <button className={`tab ${activeTab === 'summary' ? 'active' : ''}`} onClick={() => handleTabChange('summary')}>
          Attendance Summary
        </button>
        <button className={`tab ${activeTab === 'at-risk' ? 'active' : ''}`} onClick={() => handleTabChange('at-risk')}>
          At-Risk Students
        </button>
        <button className={`tab ${activeTab === 'trends' ? 'active' : ''}`} onClick={() => handleTabChange('trends')}>
          Trends
        </button>
      </div>
      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('dateFilters')}>
          <span>Date Filters</span>
          <span>{openSections.dateFilters ? '▲' : '▼'}</span>
        </div>
        {openSections.dateFilters && (
          <div className="collapsible-body">
            <div className="form-row">
              <div className="form-group">
                <label>Date From</label>
                <input type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Date To</label>
                <input type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} />
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('classFilters')}>
          <span>Class & Program Filters</span>
          <span>{openSections.classFilters ? '▲' : '▼'}</span>
        </div>
        {openSections.classFilters && (
          <div className="collapsible-body">
            <div className="form-row">
              <div className="form-group">
                <label>Class ID</label>
                <input type="text" placeholder="Optional class ID" value={filters.class_id} onChange={(e) => setFilters({ ...filters, class_id: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Program</label>
                <input type="text" placeholder="Optional program name" value={filters.program} onChange={(e) => setFilters({ ...filters, program: e.target.value })} />
              </div>
            </div>
          </div>
        )}
      </div>
      {activeTab === 'summary' && (
        <div className="card" style={{ marginTop: 'var(--spacing-xl)' }}>
          <div className="card-header">
            <h2 className="card-title">Attendance Summary</h2>
            <div style={{ display: 'flex', gap: 'var(--spacing-md)', alignItems: 'center' }}>
              <label style={{ marginBottom: 0 }}>Group by:</label>
              <select value={filters.group_by} onChange={(e) => setFilters({ ...filters, group_by: e.target.value as any })}>
                <option value="class">Class</option>
                <option value="student">Student</option>
                <option value="program">Program</option>
                <option value="date">Date</option>
              </select>
            </div>
          </div>
          {loading ? (
            <div style={{ padding: 'var(--spacing-xl)' }}>
              {[1, 2, 3].map(i => <div key={i} className="skeleton skeleton-row"></div>)}
            </div>
          ) : error ? (
            <div style={{ padding: 'var(--spacing-xl)', color: 'var(--color-error)' }}>{error}</div>
          ) : (
            <DataTable data={summaryData} columns={summaryColumns} />
          )}
        </div>
      )}
      {activeTab === 'at-risk' && (
        <div className="card" style={{ marginTop: 'var(--spacing-xl)' }}>
          <div className="card-header">
            <h2 className="card-title">At-Risk Students</h2>
            <div style={{ display: 'flex', gap: 'var(--spacing-md)', alignItems: 'center' }}>
              <label style={{ marginBottom: 0 }}>Threshold:</label>
              <input type="number" value={filters.threshold} onChange={(e) => setFilters({ ...filters, threshold: Number(e.target.value) })} min={0} max={100} style={{ width: '80px' }} />
              <span>%</span>
            </div>
          </div>
          {loading ? (
            <div style={{ padding: 'var(--spacing-xl)' }}>
              {[1, 2, 3].map(i => <div key={i} className="skeleton skeleton-row"></div>)}
            </div>
          ) : error ? (
            <div style={{ padding: 'var(--spacing-xl)', color: 'var(--color-error)' }}>{error}</div>
          ) : (
            <DataTable data={atRiskData} columns={atRiskColumns} />
          )}
        </div>
      )}
      {activeTab === 'trends' && (
        <div className="card" style={{ marginTop: 'var(--spacing-xl)' }}>
          <div className="card-header">
            <h2 className="card-title">Attendance Trends</h2>
          </div>
          <div className="empty-state">
            <div className="empty-state-title">Coming Soon</div>
            <p>Trend charts and visualizations will be available in a future release.</p>
          </div>
        </div>
      )}
    </div>
  );
}